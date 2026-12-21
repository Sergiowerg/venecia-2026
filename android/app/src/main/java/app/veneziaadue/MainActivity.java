package app.veneziaadue;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Primero Capacitor aplica el tema sin barra de título; después pantalla completa de borde a borde.
        // (Si se hace antes, Android crea una barra de título con el nombre cortado y la imagen de arranque.)
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
