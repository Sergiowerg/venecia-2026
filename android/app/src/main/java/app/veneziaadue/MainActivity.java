package app.veneziaadue;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Pantalla completa de borde a borde; los márgenes seguros los gestiona SystemBars (CSS)
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
    }
}
