package com.annian.richang;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.hardware.Camera;
import android.view.*;
import android.widget.*;
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import java.util.*;
import java.util.concurrent.*;

public class ScanActivity extends Activity implements SurfaceHolder.Callback {
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    Camera camera;
    SurfaceView preview;
    boolean resumed;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        FrameLayout frame=new FrameLayout(this); frame.setBackgroundColor(0xff14231d);
        preview=new SurfaceView(this);preview.getHolder().addCallback(this);
        frame.addView(preview,new FrameLayout.LayoutParams(-1,-1,Gravity.CENTER));
        TextView hint=new TextView(this);hint.setText("对准电脑上的日常配对码     ·     取消");
        hint.setGravity(Gravity.CENTER);hint.setTextSize(17);hint.setTextColor(-1);hint.setBackgroundColor(0xdd203d30);
        hint.setOnClickListener(v->finish());int dp=(int)(getResources().getDisplayMetrics().density*64);
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-1,dp,Gravity.BOTTOM);lp.bottomMargin=dp;
        frame.addView(hint,lp);setContentView(frame);
    }
    void start(){
        if(!resumed||camera!=null||!preview.getHolder().getSurface().isValid())return;
        try{
            camera=Camera.open();Camera.Parameters p=camera.getParameters();
            Camera.Size best=Collections.min(p.getSupportedPreviewSizes(),Comparator.comparingInt(s->Math.abs(s.width-1280)+Math.abs(s.height-720)));
            p.setPreviewSize(best.width,best.height);p.setPreviewFormat(android.graphics.ImageFormat.NV21);
            if(p.getSupportedFocusModes().contains("continuous-picture"))p.setFocusMode("continuous-picture");
            camera.setParameters(p);camera.setDisplayOrientation(90);
            int width=getResources().getDisplayMetrics().widthPixels;
            preview.setLayoutParams(new FrameLayout.LayoutParams(width,width*best.width/best.height,Gravity.CENTER));
            camera.setPreviewDisplay(preview.getHolder());camera.startPreview();camera.setOneShotPreviewCallback(this::read);
        }catch(Exception e){Toast.makeText(this,"相机不可用，请关闭其他相机应用后重试",Toast.LENGTH_LONG).show();finish();}
    }
    void read(byte[] data,Camera source){
        if(source!=camera||data==null)return;
        Camera.Size size=source.getParameters().getPreviewSize();
        worker.execute(()->{
            try{
                PlanarYUVLuminanceSource y=new PlanarYUVLuminanceSource(data,size.width,size.height,0,0,size.width,size.height,false);
                String text=new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(y))).getText();
                if(text.matches("richang4:[0-9.]{7,15}:[0-9a-f]{64}")){
                    runOnUiThread(()->{if(camera==source){setResult(RESULT_OK,new Intent().putExtra("pair",text));finish();}});return;
                }
            }catch(Exception ignored){}
            preview.postDelayed(()->{if(camera==source)source.setOneShotPreviewCallback(this::read);},100);
        });
    }
    void stop(){if(camera!=null){camera.setOneShotPreviewCallback(null);camera.release();camera=null;}}
    public void surfaceCreated(SurfaceHolder h){start();}
    public void surfaceChanged(SurfaceHolder h,int fmt,int w,int height){start();}
    public void surfaceDestroyed(SurfaceHolder h){stop();}
    protected void onResume(){super.onResume();resumed=true;start();}
    protected void onPause(){resumed=false;stop();super.onPause();}
    protected void onDestroy(){worker.shutdown();super.onDestroy();}
}
