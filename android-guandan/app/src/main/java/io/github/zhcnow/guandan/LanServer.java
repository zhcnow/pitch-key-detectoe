package io.github.zhcnow.guandan;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * 热点模式用的小服务器：同一个端口上
 *  - GET /        把牌桌网页发给连进来的手机（苹果用浏览器打开）
 *  - GET /ws      WebSocket，转发牌局消息（一行 JSON 一条）
 * 只用 java.net，不依赖安卓，方便在电脑上单独测试。
 */
public class LanServer {
    public interface Listener {
        void onConn(int id);
        void onData(int id, String text);
        void onClosed(int id);
        void onError(String msg);
    }

    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private final byte[] page;
    private final Listener listener;
    private ServerSocket server;
    private volatile boolean running;
    private final AtomicInteger nextId = new AtomicInteger(1);
    private final Map<Integer, Client> clients = new ConcurrentHashMap<>();
    public int port;

    public LanServer(byte[] page, Listener listener) { this.page = page; this.listener = listener; }

    public synchronized int start(int wantPort) throws IOException {
        if (running) return port;
        IOException last = null;
        for (int p = wantPort; p < wantPort + 10; p++) {
            try { server = new ServerSocket(p, 16); port = p; last = null; break; } catch (IOException e) { last = e; }
        }
        if (last != null) throw last;
        running = true;
        Thread t = new Thread(this::acceptLoop, "lan-accept");
        t.setDaemon(true);
        t.start();
        return port;
    }

    public synchronized void stop() {
        running = false;
        try { if (server != null) server.close(); } catch (IOException ignored) { }
        for (Client c : new ArrayList<>(clients.values())) c.close();
        clients.clear();
    }

    public void send(int id, String text) {
        Client c = clients.get(id);
        if (c != null) c.sendText(text);
    }

    /** 本机所有局域网 IPv4 地址（热点一般是 192.168.x.1） */
    public static List<String> localIps() {
        List<String> out = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        String ip = a.getHostAddress();
                        String n = ni.getName() == null ? "" : ni.getName();
                        // 热点网卡排前面
                        if (n.startsWith("ap") || n.startsWith("swlan") || n.contains("softap") || ip.endsWith(".1")) out.add(0, ip); else out.add(ip);
                    }
                }
            }
        } catch (Exception ignored) { }
        return out;
    }

    private void acceptLoop() {
        while (running) {
            try {
                Socket s = server.accept();
                s.setTcpNoDelay(true);
                Thread t = new Thread(() -> handle(s), "lan-conn");
                t.setDaemon(true);
                t.start();
            } catch (IOException e) {
                if (running) listener.onError(String.valueOf(e.getMessage()));
            }
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) != -1) {
            if (c == '\n') break;
            if (c != '\r') b.write(c);
            if (b.size() > 8192) throw new IOException("header too long");
        }
        if (c == -1 && b.size() == 0) return null;
        return b.toString("ISO-8859-1");
    }

    private void handle(Socket s) {
        try {
            s.setSoTimeout(15000);
            InputStream in = s.getInputStream();
            OutputStream out = s.getOutputStream();
            String req = readLine(in);
            if (req == null) { s.close(); return; }
            String[] parts = req.split(" ");
            String path = parts.length > 1 ? parts[1] : "/";
            String wsKey = null;
            boolean upgrade = false;
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int i = line.indexOf(':');
                if (i < 0) continue;
                String k = line.substring(0, i).trim().toLowerCase();
                String v = line.substring(i + 1).trim();
                if (k.equals("sec-websocket-key")) wsKey = v;
                if (k.equals("upgrade") && v.equalsIgnoreCase("websocket")) upgrade = true;
            }
            if (path.startsWith("/ws") && upgrade && wsKey != null) {
                String acc = java.util.Base64.getEncoder().encodeToString(
                        MessageDigest.getInstance("SHA-1").digest((wsKey + WS_GUID).getBytes(StandardCharsets.ISO_8859_1)));
                out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1));
                out.flush();
                s.setSoTimeout(0);
                Client c = new Client(nextId.getAndIncrement(), s, in, out);
                clients.put(c.id, c);
                listener.onConn(c.id);
                c.readLoop();
                return;
            }
            String q = path.indexOf('?') >= 0 ? path.substring(0, path.indexOf('?')) : path;
            if (q.equals("/") || q.equals("/index.html")) {
                writeHttp(out, "200 OK", "text/html; charset=utf-8", page);
            } else if (q.equals("/favicon.ico")) {
                writeHttp(out, "204 No Content", "text/plain", new byte[0]);
            } else {
                writeHttp(out, "404 Not Found", "text/plain; charset=utf-8", "not found".getBytes(StandardCharsets.UTF_8));
            }
            s.close();
        } catch (Exception e) {
            try { s.close(); } catch (IOException ignored) { }
        }
    }

    private static void writeHttp(OutputStream out, String status, String type, byte[] body) throws IOException {
        String h = "HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length
                + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(h.getBytes(StandardCharsets.ISO_8859_1));
        out.write(body);
        out.flush();
    }

    private class Client {
        final int id;
        final Socket sock;
        final InputStream in;
        final OutputStream out;
        volatile boolean open = true;

        Client(int id, Socket sock, InputStream in, OutputStream out) { this.id = id; this.sock = sock; this.in = in; this.out = out; }

        private int readFully(byte[] b) throws IOException {
            int n = 0;
            while (n < b.length) { int r = in.read(b, n, b.length - n); if (r < 0) throw new IOException("eof"); n += r; }
            return n;
        }

        void readLoop() {
            ByteArrayOutputStream msg = new ByteArrayOutputStream();
            try {
                while (open) {
                    int b0 = in.read();
                    if (b0 < 0) break;
                    int b1 = in.read();
                    if (b1 < 0) break;
                    boolean fin = (b0 & 0x80) != 0;
                    int op = b0 & 0x0f;
                    boolean masked = (b1 & 0x80) != 0;
                    long len = b1 & 0x7f;
                    if (len == 126) { byte[] e = new byte[2]; readFully(e); len = ((e[0] & 0xff) << 8) | (e[1] & 0xff); }
                    else if (len == 127) { byte[] e = new byte[8]; readFully(e); len = 0; for (byte x : e) len = (len << 8) | (x & 0xff); }
                    if (len > 1 << 20) throw new IOException("frame too big");
                    byte[] mask = new byte[4];
                    if (masked) readFully(mask);
                    byte[] data = new byte[(int) len];
                    readFully(data);
                    if (masked) for (int i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
                    if (op == 8) break;                       // close
                    if (op == 9) { sendFrame(10, data); continue; } // ping → pong
                    if (op == 10) continue;
                    if (op == 1 || op == 2 || op == 0) {
                        msg.write(data);
                        if (fin) {
                            String text = msg.toString("UTF-8");
                            msg.reset();
                            listener.onData(id, text);
                        }
                    }
                }
            } catch (IOException ignored) { }
            close();
        }

        synchronized void sendFrame(int op, byte[] data) {
            if (!open) return;
            try {
                ByteArrayOutputStream f = new ByteArrayOutputStream();
                f.write(0x80 | op);
                int n = data.length;
                if (n < 126) f.write(n);
                else if (n < 65536) { f.write(126); f.write(n >> 8); f.write(n & 0xff); }
                else { f.write(127); for (int i = 7; i >= 0; i--) f.write((int) (((long) n >> (8 * i)) & 0xff)); }
                f.write(data);
                out.write(f.toByteArray());
                out.flush();
            } catch (IOException e) { close(); }
        }

        void sendText(String t) { sendFrame(1, t.getBytes(StandardCharsets.UTF_8)); }

        void close() {
            boolean was;
            synchronized (this) { was = open; open = false; }
            if (!was) return;
            try { sock.close(); } catch (IOException ignored) { }
            clients.remove(id);
            listener.onClosed(id);
        }
    }
}
