import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

/// Cliente REST endurecido para Mi Oficina Virtual -> SystemCore_LH.
/// Mitiga hallazgos de ciberseguridad:
/// - Cero API keys estáticas en el código del cliente (OWASP M1 / CWE-798)
/// - Cero bypass de certificados TLS / MyHttpOverrides (OWASP M5 / CWE-295)
/// - Exige HTTPS en builds release (CWE-319)
/// - Almacenamiento cifrado Android EncryptedSharedPreferences + limpieza total en logout (CWE-312/459)
/// - Identidad derivada del JWT Bearer en servidor (sin headers usuarioId manipulables, CWE-639)
class OficinaApiService {
  OficinaApiService({String? baseUrl})
      : baseUrl = baseUrl ??
            const String.fromEnvironment(
              'SYSTEMCORE_API_URL',
              defaultValue: 'http://127.0.0.1:3000',
            );

  final String baseUrl;
  final FlutterSecureStorage _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
    iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device),
  );

  static const _kToken = 'lh_ov_jwt_token';
  static const _kUserJson = 'lh_ov_user_profile';
  static const _kPendingVisits = 'lh_ov_pending_visits';

  Uri _buildUri(String pathAndQuery) {
    final uri = Uri.parse('$baseUrl$pathAndQuery');
    if (kReleaseMode && uri.scheme != 'https') {
      throw StateError('Seguridad TLS: las compilaciones release exigen HTTPS estricto.');
    }
    return uri;
  }

  Future<String?> getToken() => _storage.read(key: _kToken);

  Future<Map<String, String>> _authHeaders() async {
    final token = await getToken();
    return {
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  Future<Map<String, dynamic>> login({
    required String identifier,
    required String password,
    String? totpCode,
  }) async {
    final res = await http.post(
      _buildUri('/api/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'step': totpCode != null && totpCode.isNotEmpty ? 'verify_otp' : 'credentials',
        'identifier': identifier.trim(),
        'password': password,
        if (totpCode != null && totpCode.isNotEmpty) 'totpCode': totpCode.trim(),
      }),
    );
    final decoded = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 200 && decoded['token'] is String) {
      await _storage.write(key: _kToken, value: decoded['token'] as String);
      if (decoded['user'] != null) {
        await _storage.write(key: _kUserJson, value: jsonEncode(decoded['user']));
      }
    }
    return decoded;
  }

  /// Limpieza total del almacenamiento cifrado al cerrar sesión (mitiga CRIT-09)
  Future<void> logout() async {
    await _storage.deleteAll();
  }

  Future<Map<String, dynamic>> fetchResource(String resource, {Map<String, String>? extra}) async {
    final params = {'resource': resource, ...?extra};
    final query = Uri(queryParameters: params).query;
    final res = await http.get(
      _buildUri('/api/mobile/oficina-virtual?$query'),
      headers: await _authHeaders(),
    );
    if (res.statusCode == 401) {
      await logout();
      throw StateError('Sesión expirada. Inicia sesión nuevamente.');
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> registrarVisita({
    required int noDist,
    required int tipoGestionId,
    required double lat,
    required double lng,
    double montoPromesa = 0,
    String? fechaPromesa,
    required String observaciones,
  }) async {
    final payload = {
      'noDist': noDist,
      'tipoGestionId': tipoGestionId,
      'lat': lat,
      'lng': lng,
      'montoPromesa': montoPromesa,
      'fechaPromesa': fechaPromesa,
      'observaciones': observaciones,
    };
    try {
      final res = await http.post(
        _buildUri('/api/mobile/oficina-virtual'),
        headers: await _authHeaders(),
        body: jsonEncode({'action': 'REGISTRAR_VISITA', 'payload': payload}),
      );
      return jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      // Cola offline cifrada (solo accesible con sesión autenticada activa)
      final existingRaw = await _storage.read(key: _kPendingVisits);
      final List<dynamic> queue = existingRaw != null ? jsonDecode(existingRaw) as List<dynamic> : [];
      final offlineFolio = 'VIS-OFF-${DateTime.now().millisecondsSinceEpoch}';
      queue.add({...payload, 'folioQr': offlineFolio});
      await _storage.write(key: _kPendingVisits, value: jsonEncode(queue));
      return {
        'success': true,
        'offlineQueued': true,
        'visita': {'folioQr': offlineFolio, 'noDist': noDist},
      };
    }
  }

  Future<int> syncPendingOfflineVisits() async {
    final existingRaw = await _storage.read(key: _kPendingVisits);
    if (existingRaw == null) return 0;
    final List<dynamic> queue = jsonDecode(existingRaw) as List<dynamic>;
    if (queue.isEmpty) return 0;

    final res = await http.post(
      _buildUri('/api/mobile/oficina-virtual'),
      headers: await _authHeaders(),
      body: jsonEncode({
        'action': 'SYNC_VISITAS_OFFLINE',
        'payload': {'visitas': queue},
      }),
    );
    if (res.statusCode == 200) {
      await _storage.delete(key: _kPendingVisits);
      return queue.length;
    }
    return 0;
  }
}
