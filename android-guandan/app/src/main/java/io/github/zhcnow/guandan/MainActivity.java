package io.github.zhcnow.guandan;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothServerSocket;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.content.ContentValues;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 掼蛋好友局：网页（打包在 App 里）+ 蓝牙传话。
 * 网页通过 window.GDBT 调用蓝牙；蓝牙事件通过 window.gdbt_on(json) 回到网页。
 * 房主开一个 RFCOMM 服务，其他手机连上来；每条消息是一行 JSON。
 */
@SuppressLint("MissingPermission")
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/index.html";
    private static final UUID UUID_INSECURE = UUID.fromString("5f0c2a8e-7b3d-4c1e-9a6f-2d8b4e7c1a93");
    private static final UUID UUID_SECURE = UUID.fromString("5f0c2a8e-7b3d-4c1e-9a6f-2d8b4e7c1a94");
    private static final int REQ_PERM = 1, REQ_ENABLE = 2;

    private WebView web;
    private BluetoothAdapter adapter;
    private volatile boolean hosting = false;
    private BluetoothServerSocket serverI, serverS;
    private final Map<Integer, Conn> conns = new ConcurrentHashMap<>();
    private int nextId = 1;
    private BroadcastReceiver scanReceiver;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        adapter = bm != null ? bm.getAdapter() : null;
        web.addJavascriptInterface(new Bridge(), "GDBT");
        web.addJavascriptInterface(new LanBridge(), "GDLAN");
        web.addJavascriptInterface(new AppBridge(), "GDAPP");
        web.loadUrl(START);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.gd_back?window.gd_back():false", v -> {
            if (!"true".equals(v)) MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        stopAll();
        if (lan != null) lan.stop();
        super.onDestroy();
    }

    // ---------- 热点模式：小服务器，苹果手机用浏览器连进来 ----------
    private LanServer lan;

    private void emitLan(String e, int id, String text) {
        try {
            JSONObject o = new JSONObject();
            o.put("e", e); o.put("id", id);
            if (text != null) o.put("text", text);
            final String js = "window.gdlan_on&&window.gdlan_on(" + JSONObject.quote(o.toString()) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (Exception ignored) { }
    }

    private byte[] lanPage() throws IOException {
        InputStream in = getAssets().open("index.html");
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[16384]; int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        String html = new String(b.toByteArray(), StandardCharsets.UTF_8);
        html = html.replaceFirst("<head>", "<head><script>window.GD_LAN=1</script>");
        return html.getBytes(StandardCharsets.UTF_8);
    }

    private class LanBridge {
        @JavascriptInterface
        public String start() {
            try {
                if (lan == null) {
                    lan = new LanServer(lanPage(), new LanServer.Listener() {
                        public void onConn(int id) { emitLan("conn", id, null); }
                        public void onData(int id, String text) { emitLan("data", id, text); }
                        public void onClosed(int id) { emitLan("closed", id, null); }
                        public void onError(String msg) { }
                    });
                }
                int port = lan.start(8080);
                runOnUiThread(() -> getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
                return info(port);
            } catch (Exception e) {
                return "{\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
            }
        }
        @JavascriptInterface
        public String ips() { return info(lan != null ? lan.port : 0); }
        @JavascriptInterface
        public void send(int id, String text) { if (lan != null) lan.send(id, text); }
        @JavascriptInterface
        public void stop() {
            if (lan != null) { lan.stop(); lan = null; }
            runOnUiThread(() -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
        }
        private String info(int port) {
            try {
                JSONObject o = new JSONObject();
                o.put("port", port);
                o.put("ips", new org.json.JSONArray(LanServer.localIps()));
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }
    }

    // ---------- 分享战绩图 / 文字 ----------
    private class AppBridge {
        @JavascriptInterface
        public void shareText(String text) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, null));
                } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface
        public boolean shareImage(String b64, String text) {
            try {
                byte[] png = Base64.decode(b64, Base64.DEFAULT);
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Images.Media.DISPLAY_NAME, "guandan-" + System.currentTimeMillis() + ".png");
                cv.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                if (Build.VERSION.SDK_INT >= 29) cv.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Guandan");
                else if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 9);
                    return false;
                }
                final Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) return false;
                OutputStream o = getContentResolver().openOutputStream(uri);
                o.write(png); o.close();
                runOnUiThread(() -> {
                    try {
                        Intent i = new Intent(Intent.ACTION_SEND);
                        i.setType("image/png");
                        i.putExtra(Intent.EXTRA_STREAM, uri);
                        if (text != null) i.putExtra(Intent.EXTRA_TEXT, text);
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(i, null));
                    } catch (Exception ignored) { }
                });
                return true;
            } catch (Exception e) { return false; }
        }
    }

    // ---------- 回到网页 ----------
    private void emit(String e, Object... kv) {
        try {
            JSONObject o = new JSONObject();
            o.put("e", e);
            for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
            final String js = "window.gdbt_on&&window.gdbt_on(" + JSONObject.quote(o.toString()) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (Exception ignored) { }
    }

    // ---------- 权限 + 打开蓝牙 ----------
    private String[] neededPerms() {
        if (Build.VERSION.SDK_INT >= 31) return new String[]{
                Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE};
        return new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }

    private void prepare() {
        if (adapter == null) { emit("error", "code", "nobt"); return; }
        List<String> miss = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 23)
            for (String p : neededPerms()) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) miss.add(p);
        if (!miss.isEmpty()) { requestPermissions(miss.toArray(new String[0]), REQ_PERM); return; }
        ensureOn();
    }

    private void ensureOn() {
        if (adapter.isEnabled()) { emit("ready"); return; }
        try { startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), REQ_ENABLE); }
        catch (Exception e) { emit("error", "code", "turnon"); }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code != REQ_PERM) return;
        for (int r : res) if (r != PackageManager.PERMISSION_GRANTED) { emit("error", "code", "noperm"); return; }
        ensureOn();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code == REQ_ENABLE) {
            if (adapter != null && adapter.isEnabled()) emit("ready");
            else emit("error", "code", "btoff");
        }
        super.onActivityResult(code, result, data);
    }

    // ---------- 房主 ----------
    private void startHost() {
        stopAll();
        hosting = true;
        try {
            Intent d = new Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE);
            d.putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, 300);
            startActivity(d);
        } catch (Exception ignored) { }
        String name = "";
        try { name = adapter.getName(); } catch (Exception ignored) { }
        emit("status", "code", "hosting", "arg", name == null ? "" : name);
        new Thread(() -> acceptLoop(true), "bt-accept-i").start();
        new Thread(() -> acceptLoop(false), "bt-accept-s").start();
    }

    private void acceptLoop(boolean insecure) {
        try {
            BluetoothServerSocket ss = insecure
                    ? adapter.listenUsingInsecureRfcommWithServiceRecord("GuandanRoom", UUID_INSECURE)
                    : adapter.listenUsingRfcommWithServiceRecord("GuandanRoomS", UUID_SECURE);
            if (insecure) serverI = ss; else serverS = ss;
            while (hosting) {
                BluetoothSocket sock = ss.accept();
                if (!hosting) { try { sock.close(); } catch (IOException ignored) { } break; }
                addConn(sock);
            }
        } catch (IOException e) {
            if (hosting && insecure) emit("status", "code", "hosterr", "arg", String.valueOf(e.getMessage()));
        }
    }

    // ---------- 加入 ----------
    private void scan() {
        stopScan();
        try {
            Set<BluetoothDevice> bonded = adapter.getBondedDevices();
            if (bonded != null) for (BluetoothDevice d : bonded) emitDevice(d, true);
        } catch (Exception ignored) { }
        scanReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                if (BluetoothDevice.ACTION_FOUND.equals(i.getAction())) {
                    BluetoothDevice d = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
                    if (d != null) emitDevice(d, d.getBondState() == BluetoothDevice.BOND_BONDED);
                } else if (BluetoothAdapter.ACTION_DISCOVERY_FINISHED.equals(i.getAction())) {
                    emit("status", "code", "scandone");
                }
            }
        };
        IntentFilter f = new IntentFilter(BluetoothDevice.ACTION_FOUND);
        f.addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED);
        registerReceiver(scanReceiver, f);
        try { adapter.startDiscovery(); emit("status", "code", "scanning"); }
        catch (Exception e) { emit("error", "code", "scanfail", "arg", String.valueOf(e.getMessage())); }
    }

    private void emitDevice(BluetoothDevice d, boolean bonded) {
        String n = null;
        try { n = d.getName(); } catch (Exception ignored) { }
        emit("device", "name", n == null ? "" : n, "addr", d.getAddress(), "bonded", bonded);
    }

    private void stopScan() {
        try { if (adapter != null) adapter.cancelDiscovery(); } catch (Exception ignored) { }
        if (scanReceiver != null) { try { unregisterReceiver(scanReceiver); } catch (Exception ignored) { } scanReceiver = null; }
    }

    private void connect(String addr) {
        stopScan();
        new Thread(() -> {
            BluetoothDevice dev;
            try { dev = adapter.getRemoteDevice(addr); } catch (Exception e) { emit("error", "code", "badaddr"); return; }
            BluetoothSocket sock = null;
            try {
                sock = dev.createInsecureRfcommSocketToServiceRecord(UUID_INSECURE);
                sock.connect();
            } catch (IOException e1) {
                try { if (sock != null) sock.close(); } catch (IOException ignored) { }
                try {
                    sock = dev.createRfcommSocketToServiceRecord(UUID_SECURE);
                    sock.connect();
                } catch (IOException e2) {
                    try { if (sock != null) sock.close(); } catch (IOException ignored) { }
                    emit("error", "code", "connfail");
                    return;
                }
            }
            addConn(sock);
        }, "bt-connect").start();
    }

    // ---------- 连接 ----------
    private void addConn(BluetoothSocket sock) {
        final int id;
        synchronized (this) { id = nextId++; }
        final Conn c = new Conn(id, sock);
        conns.put(id, c);
        String name = "";
        try { name = sock.getRemoteDevice().getName(); } catch (Exception ignored) { }
        emit("conn", "id", id, "name", name == null ? "" : name);
        new Thread(c::readLoop, "bt-read-" + id).start();
    }

    private class Conn {
        final int id;
        final BluetoothSocket sock;
        final ExecutorService out = Executors.newSingleThreadExecutor();
        volatile boolean open = true;

        Conn(int id, BluetoothSocket sock) { this.id = id; this.sock = sock; }

        void readLoop() {
            try {
                BufferedReader r = new BufferedReader(new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8));
                String line;
                while ((line = r.readLine()) != null) emit("data", "id", id, "text", line);
            } catch (IOException ignored) { }
            close(true);
        }

        void send(String text) {
            if (!open) return;
            out.execute(() -> {
                try {
                    OutputStream o = sock.getOutputStream();
                    o.write((text + "\n").getBytes(StandardCharsets.UTF_8));
                    o.flush();
                } catch (IOException e) { close(true); }
            });
        }

        void close(boolean notify) {
            if (!open) return;
            open = false;
            try { sock.close(); } catch (IOException ignored) { }
            out.shutdown();
            conns.remove(id);
            if (notify) emit("closed", "id", id);
        }
    }

    private void stopAll() {
        hosting = false;
        stopScan();
        try { if (serverI != null) serverI.close(); } catch (IOException ignored) { }
        try { if (serverS != null) serverS.close(); } catch (IOException ignored) { }
        serverI = serverS = null;
        for (Conn c : conns.values()) c.close(false);
        conns.clear();
    }

    // ---------- 给网页用的接口 ----------
    private class Bridge {
        @JavascriptInterface public void prepare() { runOnUiThread(MainActivity.this::prepare); }
        @JavascriptInterface public void host() { runOnUiThread(MainActivity.this::startHost); }
        @JavascriptInterface public void scan() { runOnUiThread(MainActivity.this::scan); }
        @JavascriptInterface public void connect(String addr) { runOnUiThread(() -> MainActivity.this.connect(addr)); }
        @JavascriptInterface public void send(int id, String text) { Conn c = conns.get(id); if (c != null) c.send(text); }
        @JavascriptInterface public void stop() { runOnUiThread(MainActivity.this::stopAll); }
        @JavascriptInterface public String name() { try { return adapter != null ? adapter.getName() : ""; } catch (Exception e) { return ""; } }
    }
}
