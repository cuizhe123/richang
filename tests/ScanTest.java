package com.annian.richang;
import javax.imageio.ImageIO;
import java.io.*;
import com.google.zxing.*;
import com.google.zxing.qrcode.QRCodeReader;
import com.google.zxing.common.HybridBinarizer;
public class ScanTest {
 public static void main(String[] args)throws Exception{
  java.awt.image.BufferedImage img=ImageIO.read(new File(args[0]));
  int w=img.getWidth(),h=img.getHeight();byte[] data=new byte[w*h];
  for(int y=0;y<h;y++)for(int x=0;x<w;x++)data[x*h+(h-1-y)]=(byte)img.getRGB(x,y);
  PlanarYUVLuminanceSource y=new PlanarYUVLuminanceSource(data,h,w,0,0,h,w,false);
  System.out.print(new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(y))).getText());
 }
}
