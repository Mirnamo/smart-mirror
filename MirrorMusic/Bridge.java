package local.mirror.music;

import android.content.*;
import android.media.MediaMetadata;
import android.graphics.Bitmap;
import android.util.Base64;
import android.media.AudioManager;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Instances;
import android.database.Cursor;
import org.json.JSONArray;
import android.view.KeyEvent;

import android.media.session.*;
import android.service.notification.NotificationListenerService;
import java.io.*;
import java.net.*;
import org.json.JSONObject;

public class Bridge extends NotificationListenerService {
  static final String APP="com.apple.android.music";
  static volatile ServerSocket socket;
  static volatile boolean connected;
  public void onListenerConnected(){connected=true;start(this);}
  public void onListenerDisconnected(){connected=false;shutdownIfIdle();}
  public void onDestroy(){onListenerDisconnected();super.onDestroy();}
  static synchronized void shutdownIfIdle(){
    if(!connected && Main.test==null && socket!=null){
      try{socket.close();}catch(IOException ignored){}
      socket=null;
    }
  }
  static synchronized void start(Context ctx){
    if(socket!=null)return;
    try{
      ServerSocket s=new ServerSocket(18765,4,InetAddress.getByName("127.0.0.1"));
      socket=s;
      Context app=ctx.getApplicationContext();
      new Thread(()->{
        while(!s.isClosed()){
          try(Socket client=s.accept()){serve(app,client);}catch(Exception ignored){}
        }
      }).start();
    }catch(IOException e){android.util.Log.e("MirrorMusic","Local port unavailable",e);}
  }
  static synchronized JSONObject command(Context c,String action)throws Exception{
    MediaController player=null;
    final boolean demo=Main.test!=null;
    if(demo)player=Main.test.getController();
    else if(connected){
      for(MediaController m:c.getSystemService(MediaSessionManager.class).getActiveSessions(new ComponentName(c,Bridge.class))){
        if(APP.equals(m.getPackageName())){player=m;break;}
      }
    }
    JSONObject out=new JSONObject();
    AudioManager audio=c.getSystemService(AudioManager.class);
    if(action.equals("louder")||action.equals("quieter")){
      audio.adjustStreamVolume(AudioManager.STREAM_MUSIC,action.equals("louder")?1:-1,0);
      action="status";
    }
    out.put("volume",audio.getStreamVolume(AudioManager.STREAM_MUSIC));
    out.put("maxVolume",audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
    if(player==null)return out.put("message","Start playback in the Apple Music Android app.");
    MediaController.TransportControls controls=player.getTransportControls();
    if(!demo&&!action.equals("status")){
      int key;
      switch(action){
        case "play":key=KeyEvent.KEYCODE_MEDIA_PLAY;break;
        case "pause":key=KeyEvent.KEYCODE_MEDIA_PAUSE;break;
        case "next":key=KeyEvent.KEYCODE_MEDIA_NEXT;break;
        case "previous":key=KeyEvent.KEYCODE_MEDIA_PREVIOUS;break;
        default:throw new IOException();
      }
      player.dispatchMediaButtonEvent(new KeyEvent(KeyEvent.ACTION_DOWN,key));
      player.dispatchMediaButtonEvent(new KeyEvent(KeyEvent.ACTION_UP,key));
    }else switch(action){
      case "play":controls.play();break;
      case "pause":controls.pause();break;
      case "next":controls.skipToNext();break;
      case "previous":controls.skipToPrevious();break;
      case "status":break;
      default:throw new IOException();
    }
    MediaMetadata m=player.getMetadata();
    PlaybackState state=player.getPlaybackState();
    if(m!=null){
      out.put("title",m.getString(MediaMetadata.METADATA_KEY_TITLE));
      out.put("artist",m.getString(MediaMetadata.METADATA_KEY_ARTIST));
      out.put("album",m.getString(MediaMetadata.METADATA_KEY_ALBUM));
      Bitmap art=m.getDescription().getIconBitmap();
      if(art!=null&&!art.isRecycled()){
        int edge=Math.min(384,Math.max(art.getWidth(),art.getHeight()));
        float scale=(float)edge/Math.max(art.getWidth(),art.getHeight());
        Bitmap small=Bitmap.createScaledBitmap(art,Math.max(1,Math.round(art.getWidth()*scale)),Math.max(1,Math.round(art.getHeight()*scale)),true);
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
        if(small.compress(Bitmap.CompressFormat.JPEG,86,bytes))
          out.put("art","data:image/jpeg;base64,"+Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP));
        if(small!=art)small.recycle();
      }
    }
    return out.put("demo",demo).put("playing",state!=null&&state.getState()==PlaybackState.STATE_PLAYING);
  }
  static JSONObject calendar(Context c,String action)throws Exception{
    JSONObject out=new JSONObject();
    if(c.checkSelfPermission(android.Manifest.permission.READ_CALENDAR)!=0)
      return out.put("message","Open Mirror Music on Android, tap Allow read access to Android calendars, then return and refresh.");
    try{
      JSONArray rows=new JSONArray();
      if(action.equals("calendars")){
        try(Cursor r=c.getContentResolver().query(Calendars.CONTENT_URI,
          new String[]{Calendars._ID,Calendars.CALENDAR_DISPLAY_NAME,Calendars.ACCOUNT_NAME},
          Calendars.SYNC_EVENTS+"=1",null,null)){
          if(r==null)throw new IOException();
          while(r.moveToNext())rows.put(new JSONObject().put("id",r.getString(0))
            .put("name",r.getString(1)).put("account",r.getString(2)));
        }
      }else{
        long now=System.currentTimeMillis();
        android.net.Uri.Builder uri=Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(uri,now);
        ContentUris.appendId(uri,now+7L*86400000);
        String filter=Instances.CALENDAR_ID+"=? AND "+Instances.ALL_DAY+"=0 AND "+
          "("+Instances.STATUS+" IS NULL OR "+Instances.STATUS+"!=2) AND ("+Instances.SELF_ATTENDEE_STATUS+" IS NULL OR "+Instances.SELF_ATTENDEE_STATUS+"!=2) AND "+Instances.END+">?";
        try(Cursor r=c.getContentResolver().query(uri.build(),
          new String[]{Instances.BEGIN,Instances.END,Instances.TITLE,Instances.ACCESS_LEVEL},
          filter,new String[]{action.substring(7),Long.toString(now)},Instances.BEGIN+" ASC")){
          if(r==null)throw new IOException();
          while(rows.length()<60&&r.moveToNext())rows.put(new JSONObject()
            .put("start",r.getLong(0)).put("end",r.getLong(1))
            .put("title",r.getInt(3)==Instances.ACCESS_PRIVATE||r.getInt(3)==Instances.ACCESS_CONFIDENTIAL?"Busy":r.getString(2)));
        }
      }
      return out.put("rows",rows);
    }catch(Exception e){return out.put("message","Calendar unavailable. Check Android calendar sync and permissions.");}
  }
  static void serve(Context c,Socket client)throws Exception{
    client.setSoTimeout(1500);
    BufferedReader in=new BufferedReader(new InputStreamReader(client.getInputStream(),"US-ASCII"));
    String line=in.readLine();
    if(line==null||!line.matches("(POST|OPTIONS) /(status|play|pause|next|previous|louder|quieter|calendars|events-[0-9]{1,19}) HTTP/1.[01]"))return;
    boolean origin=false,custom=false,host=false;
    for(int i=0;i<48;i++){
      String h=in.readLine();
      if(h==null||h.length()>4096)return;
      if(h.isEmpty())break;
      if(h.equalsIgnoreCase("Origin: http://localhost:8080"))origin=true;
      if(h.equalsIgnoreCase("Host: 127.0.0.1:18765"))host=true;
      if(h.equalsIgnoreCase("X-Mirror: music"))custom=true;
    }
    boolean pre=line.startsWith("OPTIONS");
    if(!origin||!host||(!pre&&!custom))return;
    String action=line.split(" ")[1].substring(1);
    String json=pre?"{}":(action.equals("calendars")||action.startsWith("events-")?calendar(c,action):command(c,action)).toString();
    String headers="HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: http://localhost:8080\r\nAccess-Control-Allow-Methods: POST\r\nAccess-Control-Allow-Headers: X-Mirror\r\nCache-Control: no-store\r\nContent-Type: application/json\r\nConnection: close\r\n\r\n";
    client.getOutputStream().write((headers+json).getBytes("UTF-8"));
  }
}

