import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lanapp_distribuidora/main.dart';
import 'package:lanapp_distribuidora/services/core_api_service.dart';

void main() {
  test('CoreApiService enforces default API endpoint', () {
    final api = CoreApiService();
    expect(api.baseUrl, isNotEmpty);
  });

  testWidgets('LanApp shows real login screen by default', (WidgetTester tester) async {
    await tester.pumpWidget(const LanApp());
    await tester.pump();
    expect(find.text('LanApp Distribuidora'), findsOneWidget);
    expect(find.text('Iniciar Sesión'), findsOneWidget);
  });

  testWidgets('LanApp authenticated shell renders on mobile viewport', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1200, 2400);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const LanApp(initialAuthenticated: true));
    await tester.pump();
    expect(find.text('Inicio'), findsWidgets);
    expect(find.text('Relación'), findsWidgets);
  });
}
