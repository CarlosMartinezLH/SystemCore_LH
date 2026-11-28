import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

/// Servicio REST oficial y endurecido de LanApp Distribuidoras -> SystemCore_LH
/// - Paridad 100% con DistribuidorasApi / lanahora_app
/// - Cero API keys estáticas en el cliente (proxy server-side para CURP y OCR INE)
/// - Exige HTTPS en builds release (CWE-319)
class CoreApiService {
  CoreApiService({
    this.baseUrl = const String.fromEnvironment(
      'SYSTEMCORE_API_URL',
      defaultValue: 'http://127.0.0.1:3000',
    ),
    this.authToken,
  });

  final String baseUrl;
  String? authToken;

  Uri _uri(String pathAndQuery) {
    final parsed = Uri.parse('$baseUrl$pathAndQuery');
    if (kReleaseMode && parsed.scheme != 'https') {
      throw StateError('Seguridad TLS: las compilaciones release requieren HTTPS.');
    }
    return parsed;
  }

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (authToken != null && authToken!.isNotEmpty)
          'Authorization': 'Bearer $authToken',
      };

  Future<Map<String, dynamic>> login(String identifier, String password, {String? otpCode}) async {
    final res = await http.post(
      _uri('/api/auth/login'),
      headers: _headers,
      body: jsonEncode({
        'step': otpCode != null && otpCode.isNotEmpty ? 'verify_otp' : 'credentials',
        'identifier': identifier.trim(),
        'password': password,
        if (otpCode != null && otpCode.isNotEmpty) 'totpCode': otpCode.trim(),
      }),
    );
    final decoded = jsonDecode(res.body) as Map<String, dynamic>;
    if (decoded['token'] is String) {
      authToken = decoded['token'] as String;
    }
    return decoded;
  }

  Future<Map<String, dynamic>> solicitarActivacion(int noDist, String email) async {
    final res = await http.post(
      _uri('/api/auth/activate'),
      headers: _headers,
      body: jsonEncode({'step': 'request_otp', 'noDist': noDist, 'email': email}),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> confirmarActivacion(int noDist, String otpCode, String newPassword) async {
    final res = await http.post(
      _uri('/api/auth/activate'),
      headers: _headers,
      body: jsonEncode({
        'step': 'confirm',
        'noDist': noDist,
        'otpCode': otpCode.trim(),
        'newPassword': newPassword,
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> solicitarRestablecer(String identifier) async {
    final res = await http.post(
      _uri('/api/auth/reset-password'),
      headers: _headers,
      body: jsonEncode({'step': 'request_otp', 'identifier': identifier.trim()}),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> confirmarRestablecer(String identifier, String otpCode, String newPassword) async {
    final res = await http.post(
      _uri('/api/auth/reset-password'),
      headers: _headers,
      body: jsonEncode({
        'step': 'confirm',
        'identifier': identifier.trim(),
        'otpCode': otpCode.trim(),
        'newPassword': newPassword,
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchContactoPublico() async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?resource=contacto'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchResumenDistribuidor(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=resumen'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchRelacion(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=relacion'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchCalendario() async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?resource=calendario'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchPlazos(double monto) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?resource=plazos&monto=$monto'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchClientes(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=clientes'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchClienteDetalle(int clienteId) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?resource=cliente_detalle&clienteId=$clienteId'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchValeras(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=valeras'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchCreditos(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=creditos'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchOrdenesTienda(int noDist) async {
    final res = await http.get(_uri('/api/mobile/distribuidoras?noDist=$noDist&resource=ordenes_tienda'), headers: _headers);
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> toggleBloqueoCliente(int personaId, bool bloqueado) async {
    final res = await http.post(
      _uri('/api/mobile/distribuidoras'),
      headers: _headers,
      body: jsonEncode({
        'action': 'BLOQUEO_CLIENTE',
        'payload': {'personaId': personaId, 'bloqueado': bloqueado},
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> emitirValeDigital({
    required int noDist,
    required String clienteNombre,
    required double monto,
    required int plazos,
  }) async {
    final res = await http.post(
      _uri('/api/mobile/distribuidoras'),
      headers: _headers,
      body: jsonEncode({
        'action': 'EMITIR_VALE',
        'payload': {'noDist': noDist, 'clienteNombre': clienteNombre, 'monto': monto, 'plazos': plazos},
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> cancelarVale({required String folio, required String motivo}) async {
    final res = await http.post(
      _uri('/api/mobile/distribuidoras'),
      headers: _headers,
      body: jsonEncode({
        'action': 'CANCELAR_VALE',
        'payload': {'folio': folio, 'motivo': motivo},
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> validarCurpRenapoSat(String curp) async {
    final res = await http.post(
      _uri('/api/kyc/validate-curp'),
      headers: _headers,
      body: jsonEncode({'curp': curp.trim().toUpperCase()}),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> validarOcrIne(String anversoBase64, {String? reversoBase64}) async {
    final res = await http.post(
      _uri('/api/kyc/ocr-ine'),
      headers: _headers,
      body: jsonEncode({
        'imagenAnversoBase64': anversoBase64,
        if (reversoBase64 != null) 'imagenReversoBase64': reversoBase64,
      }),
    );
    return jsonDecode(res.body) as Map<String, dynamic>;
  }
}
