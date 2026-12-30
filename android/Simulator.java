package com.dineshba25.enginesandbox;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

// An HTTPS origin keeps module imports, sensors, saves and model fetches
// working without a server, file access, a JS bridge or network permission.
public final class Simulator extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/?city";
    private FrameLayout stage;
    private WebView game;

    private static boolean local(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getEncodedAuthority());
    }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".glb")) return "model/gltf-binary";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        return "application/octet-stream";
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private final class BundledSite extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !local(request.getUrl());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getPath();
            if (!local(url) || !"GET".equals(request.getMethod()) || path == null ||
                    !path.startsWith("/") || path.contains("..") || path.contains("\\") ||
                    path.contains("//") || path.indexOf(0) >= 0) return missing();
            if (path.equals("/")) path = "/index.html";
            try {
                InputStream stream = getAssets().open("game" + path);
                String type = mime(path);
                return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null,
                        200, "OK", Collections.singletonMap("Cache-Control", "no-store"), stream);
            } catch (IOException absent) {
                return missing();
            }
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail cause) {
            stage.removeView(view);
            view.destroy();
            if (game == view) game = null;
            if (!isFinishing() && !isDestroyed()) {
                new AlertDialog.Builder(Simulator.this)
                    .setTitle("Game interrupted")
                    .setMessage("Android closed the 3D view. Reopen Port Alder?")
                    .setPositiveButton("Reopen", (dialog, which) -> startGame())
                    .setNegativeButton("Close", (dialog, which) -> finish())
                    .setOnCancelListener(dialog -> finish()).show();
            }
            return true;
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        stage = new FrameLayout(this);
        stage.setBackgroundColor(Color.BLACK);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            stage.setOnApplyWindowInsetsListener((view, insets) -> {
                // Keep the sticks out of camera cutouts even with the bars hidden.
                android.graphics.Insets edge = insets.getInsets(
                        WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edge.left, edge.top, edge.right, edge.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        }
        setContentView(stage);
        startGame();
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::goBack);
    }

    private void startGame() {
        game = new WebView(this);
        game.setBackgroundColor(Color.BLACK);
        WebSettings prefs = game.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setMediaPlaybackRequiresUserGesture(false);
        game.setWebViewClient(new BundledSite());
        stage.addView(game);
        game.requestFocus();
        game.loadUrl(HOME);
    }

    @Override public void onWindowFocusChanged(boolean active) {
        super.onWindowFocusChanged(active);
        if (!active) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            stage.setSystemUiVisibility(View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    private void goBack() {
        if (game != null && game.canGoBack()) game.goBack();
        else finish();
    }

    @Override public void onBackPressed() { goBack(); }

    @Override protected void onPause() {
        if (game != null) {
            game.onPause();
            game.pauseTimers();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) {
            game.resumeTimers();
            game.onResume();
        }
    }

    @Override protected void onDestroy() {
        if (game != null) {
            stage.removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
