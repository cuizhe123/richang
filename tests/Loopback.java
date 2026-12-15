package com.annian.richang;
public class Loopback {
 public static void main(String[] args)throws Exception {
  System.out.print(Exchange.run("127.0.0.1",args[0],args.length>1?args[1]:"{\"text\":\"手机测试\"}"));
 }
}
