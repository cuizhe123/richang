package com.annian.richang;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.*;

final class Exchange {
    static byte[] crypt(int mode, String code, byte[] nonce,byte[] iv, byte[] body) throws Exception {
        byte[] key = MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8));
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode, new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
        cipher.updateAAD(new byte[]{(byte)(mode == Cipher.ENCRYPT_MODE ? 1 : 2)});
        cipher.updateAAD(nonce);
        return cipher.doFinal(body);
    }
    static byte[] tag(String code,String label,byte[] salt)throws Exception{
        Mac mac=Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8)),"HmacSHA256"));
        mac.update(label.getBytes(StandardCharsets.UTF_8));return mac.doFinal(salt);
    }
    static String discover(String code)throws Exception{
        try(DatagramSocket socket=new DatagramSocket()){
            socket.setBroadcast(true);socket.setSoTimeout(1500);
            byte[] salt=new byte[16];new SecureRandom().nextBytes(salt);
            byte[] query=java.util.Arrays.copyOf(salt,48);
            System.arraycopy(tag(code,"find",salt),0,query,16,32);
            socket.send(new DatagramPacket(query,48,InetAddress.getByName("255.255.255.255"),42762));
            byte[] bytes=new byte[64];DatagramPacket reply=new DatagramPacket(bytes,64);socket.receive(reply);
            int len=reply.getLength();if(len<40||len>48)throw new IOException();
            String host=new String(bytes,0,len-33,StandardCharsets.US_ASCII);
            if(!MessageDigest.isEqual(tag(code,"here"+host,salt),java.util.Arrays.copyOfRange(bytes,len-32,len)))throw new IOException();
            return host;
        }
    }
    static String run(String address,String code,String json) throws Exception {
        if(!address.matches("(\\d{1,3}\\.){3}\\d{1,3}") || !code.matches("[0-9a-f]{64}")) throw new IOException();
        InetAddress host = InetAddress.getByName(address);
        if(!host.isSiteLocalAddress() && !host.isLoopbackAddress()) throw new IOException();
        try(Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host,42761),3000);
            socket.setSoTimeout(4000);
            DataInputStream in=new DataInputStream(socket.getInputStream());
            byte[] nonce=new byte[24];in.readFully(nonce);
            socket.setSoTimeout(185000);
            byte[] iv = new byte[12]; new SecureRandom().nextBytes(iv);
            byte[] body=crypt(Cipher.ENCRYPT_MODE,code,nonce,iv,json.getBytes(StandardCharsets.UTF_8));
            DataOutputStream out=new DataOutputStream(socket.getOutputStream());
            out.writeInt(body.length+12); out.write(iv); out.write(body); out.flush();
            int size=in.readInt(); if(size<28 || size>8388608) throw new IOException();
            in.readFully(iv); body=new byte[size-12]; in.readFully(body);
            return new String(crypt(Cipher.DECRYPT_MODE,code,nonce,iv,body),StandardCharsets.UTF_8);
        }
    }
}
