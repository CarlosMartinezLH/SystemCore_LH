import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mi_oficina_virtual_la/screens/login_screen.dart';
import 'package:mi_oficina_virtual_la/services/oficina_api_service.dart';
import 'package:mi_oficina_virtual_la/theme/ballast_theme.dart';

void main() {
  testWidgets('OficinaLoginScreen renders Ballast login shell', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: buildBallastTheme(),
        home: OficinaLoginScreen(api: OficinaApiService()),
      ),
    );
    await tester.pump();
    expect(find.text('Mi Oficina Virtual · LanAhora'), findsOneWidget);
    expect(find.byType(FilledButton), findsOneWidget);
  });
}
