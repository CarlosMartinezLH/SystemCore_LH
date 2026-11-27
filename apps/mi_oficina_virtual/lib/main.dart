import 'package:flutter/material.dart';
import 'screens/login_screen.dart';
import 'screens/main_shell.dart';
import 'services/oficina_api_service.dart';
import 'theme/ballast_theme.dart';

/// Punto de entrada endurecido de Mi Oficina Virtual (LanAhora 2026)
/// - Eliminado MyHttpOverrides (CWE-295 TLS bypass)
/// - Eliminado acceso Local sin autenticación (CWE-287/306)
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MiOficinaVirtualApp());
}

class MiOficinaVirtualApp extends StatefulWidget {
  const MiOficinaVirtualApp({super.key});

  @override
  State<MiOficinaVirtualApp> createState() => _MiOficinaVirtualAppState();
}

class _MiOficinaVirtualAppState extends State<MiOficinaVirtualApp> {
  final OficinaApiService _api = OficinaApiService();
  late final Future<String?> _tokenFuture = _api.getToken();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Mi Oficina Virtual · LanAhora',
      debugShowCheckedModeBanner: false,
      theme: buildBallastTheme(),
      home: FutureBuilder<String?>(
        future: _tokenFuture,
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return const Scaffold(
              body: Center(child: CircularProgressIndicator(color: BallastColors.royalBlue)),
            );
          }
          final hasToken = snap.data != null && snap.data!.isNotEmpty;
          return hasToken ? OficinaMainShell(api: _api) : OficinaLoginScreen(api: _api);
        },
      ),
    );
  }
}
