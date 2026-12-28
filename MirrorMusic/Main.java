package local.mirror.music;

import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.content.Intent;
import android.provider.Settings;
import android.media.session.*;
import android.media.MediaMetadata;

public class Main extends Activity {
  static MediaSession test;
  static int track;
  static boolean playing;
  static void update() {
    test.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,"Test track "+track)
      .putString(MediaMetadata.METADATA_KEY_ARTIST,"Silent control test").build());
    test.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY|PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_SKIP_TO_NEXT|PlaybackState.ACTION_SKIP_TO_PREVIOUS)
      .setState(playing?PlaybackState.STATE_PLAYING:PlaybackState.STATE_PAUSED,0,playing?1:0).build());
  }
  static synchronized void stopTest(){
    if(test!=null){test.release();test=null;}
  }
  void begin(){
    stopTest();
    track=1; playing=false;
    test=new MediaSession(this,"Mirror test");
    test.setCallback(new MediaSession.Callback(){
      public void onPlay(){playing=true;update();}
      public void onPause(){playing=false;update();}
      public void onSkipToNext(){track++;update();}
      public void onSkipToPrevious(){track=Math.max(1,track-1);update();}
    });
    update();test.setActive(true);Bridge.start(this);
    Toast.makeText(this,"Silent test active. Return to the mirror.",Toast.LENGTH_LONG).show();
  }
  public void onCreate(Bundle b){
    super.onCreate(b);
    LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(44,100,44,40);
    TextView t=new TextView(this);t.setTextSize(21);
    t.setText("Mirror Music\n\nInstall Apple Music and start a song there. Enable notification access for Mirror Music to control the active Apple Music session. Android grants broad access. This app does not read notification content.\n\nControls are shared by all mirror profiles on this device.\n");
    l.addView(t);
    for(String name:new String[]{"Open notification settings","Open Apple Music","Start silent test","End test"}){
      Button btn=new Button(this);btn.setText(name);l.addView(btn);
      btn.setOnClickListener(v->{
        if(name.startsWith("Start"))begin();
        else if(name.startsWith("End")){stopTest();Bridge.shutdownIfIdle();}
        else if(name.contains("settings"))startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
        else {
          Intent i=getPackageManager().getLaunchIntentForPackage(Bridge.APP);
          if(i!=null)startActivity(i);
          else Toast.makeText(this,"Apple Music is not installed",Toast.LENGTH_LONG).show();
        }
      });
    }
    Button permission=new Button(this);
    permission.setText("Allow read access to Android calendars");
    permission.setOnClickListener(v->requestPermissions(new String[]{android.Manifest.permission.READ_CALENDAR},42));
    l.addView(permission);
    android.widget.ScrollView scroll=new android.widget.ScrollView(this);
    scroll.addView(l);
    setContentView(scroll);
  }
}
