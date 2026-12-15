package com.annian.richang;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import android.view.*;
import java.io.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
    WebView browser;
    ValueCallback<Uri[]> picker;
    String backup;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        browser=new WebView(this);
        android.widget.FrameLayout safe=new android.widget.FrameLayout(this);
        safe.setBackgroundColor(0xfffffcf5);
        safe.addView(browser,new android.widget.FrameLayout.LayoutParams(-1,-1));
        if(android.os.Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            safe.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
            getWindow().setStatusBarColor(0x00000000);
            getWindow().setNavigationBarColor(0x00000000);
        }
        setContentView(safe);
        if(android.os.Build.VERSION.SDK_INT>=30){
            int light=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(light,light);
        }
        safe.requestApplyInsets();
        WebSettings s=browser.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true);
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                if(r.isForMainFrame() && r.getUrl().toString().equals("https://richang.invalid/")){
                    try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        browser.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);
                return true;
            }
        });
        browser.addJavascriptInterface(new Bridge(),"phone");
        browser.loadUrl("https://richang.invalid/");
    }
    public class Bridge {
        @JavascriptInterface public void scan(){runOnUiThread(()->{
            if(checkSelfPermission(android.Manifest.permission.CAMERA)!=0)requestPermissions(new String[]{android.Manifest.permission.CAMERA},9);
            else startActivityForResult(new Intent(MainActivity.this,ScanActivity.class),3);
        });}
        @JavascriptInterface public void save(String json){runOnUiThread(()->{
            backup=json;
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE,"日常备份.json"),2);
        });}
        @JavascriptInterface public boolean paired(){return getPreferences(0).contains("pair");}
        @JavascriptInterface public boolean remember(String host,String key){
            if(!key.matches("[0-9a-f]{64}"))return false;
            return getPreferences(0).edit().putString("pair",key).putString("host",host).commit();
        }
        @JavascriptInterface public void forget(){getPreferences(0).edit().clear().commit();}
        @JavascriptInterface public void send(String address,String code,String json,String token){
            new Thread(()->{
                String result;
                try{
                    if(code.isEmpty()){
                        String saved=getPreferences(0).getString("pair",null);
                        if(saved==null)throw new IOException();
                        try{result=Exchange.run(getPreferences(0).getString("host",""),saved,json);}
                        catch(IOException offline){
                            String host=Exchange.discover(saved);result=Exchange.run(host,saved,json);
                            if(saved.equals(getPreferences(0).getString("pair",null)))remember(host,saved);
                        }
                    }else result=Exchange.run(address,code,json);
                }catch(Exception e){result="";}
                String js="receiveSync("+JSONObject.quote(token)+","+JSONObject.quote(result)+")";
                runOnUiThread(()->{if(!isDestroyed())browser.evaluateJavascript(js,null);});
            }).start();
        }
    }
    @Override public void onRequestPermissionsResult(int n,String[] names,int[] result){
        super.onRequestPermissionsResult(n,names,result);
        if(n==9 && result.length>0 && result[0]==0)new Bridge().scan();
        else Toast.makeText(this,"请在应用权限中允许相机后再扫码",Toast.LENGTH_LONG).show();
    }
    @Override protected void onResume(){super.onResume();if(browser!=null)browser.evaluateJavascript("window.resumeSync?.()",null);}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==3 && result==RESULT_OK && data!=null)
            browser.evaluateJavascript("acceptPair("+JSONObject.quote(data.getStringExtra("pair"))+")",null);
        Uri uri=result==RESULT_OK && data!=null ? data.getData() : null;
        if(request==1 && picker!=null){picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;}
        if(request==2){
            if(uri!=null && backup!=null){
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    out.write(backup.getBytes("UTF-8"));out.flush();
                    Toast.makeText(this,"已导出备份",Toast.LENGTH_SHORT).show();
                }catch(Exception e){Toast.makeText(this,"备份导出失败",Toast.LENGTH_LONG).show();}
            }
            backup=null;
        }
    }
    @Override public void onBackPressed(){browser.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}return false})()",r->{if(!"true".equals(r))moveTaskToBack(true);});}
}
