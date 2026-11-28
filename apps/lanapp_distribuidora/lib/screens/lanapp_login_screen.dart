import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../services/core_api_service.dart';

/// Pantalla de inicio de sesión real de LanApp Distribuidoras
/// Conecta directamente a POST /api/auth/login (#Distribuidora + contraseña)
/// y permite activar cuenta (/api/auth/activate) o restablecer contraseña (/api/auth/reset-password).
class LanAppLoginScreen extends StatefulWidget {
  const LanAppLoginScreen({
    super.key,
    required this.api,
    required this.onAuthenticated,
    this.onDemoBypass,
  });

  final CoreApiService api;
  final void Function(Map<String, dynamic> distribuidora, String token) onAuthenticated;
  final VoidCallback? onDemoBypass;

  @override
  State<LanAppLoginScreen> createState() => _LanAppLoginScreenState();
}

class _LanAppLoginScreenState extends State<LanAppLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _distCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _obscure = true;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _distCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await widget.api.login(_distCtrl.text.trim(), _passCtrl.text);
      if (res['success'] == true && res['token'] is String) {
        final dv = (res['distribuidora'] as Map?)?.cast<String, dynamic>() ?? <String, dynamic>{};
        widget.onAuthenticated(dv, res['token'] as String);
        return;
      }
      setState(() {
        _error = (res['error'] ?? 'No se pudo iniciar sesión. Verifica tus datos.').toString();
      });
    } catch (e) {
      setState(() {
        _error = 'Error de conexión con el servidor (${widget.api.baseUrl}): $e';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openActivationSheet() async {
    final distCtrl = TextEditingController(text: _distCtrl.text.trim());
    final emailCtrl = TextEditingController();
    final otpCtrl = TextEditingController();
    final passCtrl = TextEditingController();
    bool otpSent = false;
    String statusMsg = '';

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Activar cuenta Distribuidora',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0065B0)),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: distCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Número de Distribuidora',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'Correo registrado',
                  border: OutlineInputBorder(),
                ),
              ),
              if (otpSent) ...[
                const SizedBox(height: 10),
                TextField(
                  controller: otpCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: const InputDecoration(
                    labelText: 'Código OTP (6 dígitos)',
                    border: OutlineInputBorder(),
                    counterText: '',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: passCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'Nueva contraseña (mín. 8 caracteres)',
                    border: OutlineInputBorder(),
                  ),
                ),
              ],
              if (statusMsg.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(statusMsg, style: const TextStyle(fontSize: 12, color: Color(0xFF0065B0))),
              ],
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFF0065B0)),
                onPressed: () async {
                  final noDist = int.tryParse(distCtrl.text.trim()) ?? 0;
                  if (noDist <= 0) {
                    setModalState(() => statusMsg = 'Ingresa un número de distribuidora válido.');
                    return;
                  }
                  try {
                    if (!otpSent) {
                      final r = await widget.api.solicitarActivacion(noDist, emailCtrl.text.trim());
                      setModalState(() {
                        otpSent = r['success'] == true;
                        statusMsg = (r['message'] ?? r['error'] ?? '').toString();
                      });
                    } else {
                      final r = await widget.api.confirmarActivacion(noDist, otpCtrl.text.trim(), passCtrl.text);
                      if (r['success'] == true && ctx.mounted) {
                        Navigator.of(ctx).pop();
                        if (mounted) {
                          _distCtrl.text = noDist.toString();
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text((r['message'] ?? 'Cuenta activada.').toString())),
                          );
                        }
                      } else {
                        setModalState(() => statusMsg = (r['error'] ?? 'Error al activar').toString());
                      }
                    }
                  } catch (e) {
                    setModalState(() => statusMsg = 'Error: $e');
                  }
                },
                child: Text(otpSent ? 'Confirmar y activar cuenta' : 'Enviar código de verificación'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openResetPasswordSheet() async {
    final idCtrl = TextEditingController(text: _distCtrl.text.trim());
    final otpCtrl = TextEditingController();
    final passCtrl = TextEditingController();
    bool otpSent = false;
    String statusMsg = '';

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Restablecer contraseña',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0065B0)),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: idCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Número de Distribuidora',
                  border: OutlineInputBorder(),
                ),
              ),
              if (otpSent) ...[
                const SizedBox(height: 10),
                TextField(
                  controller: otpCtrl,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: const InputDecoration(
                    labelText: 'Código OTP (6 dígitos)',
                    border: OutlineInputBorder(),
                    counterText: '',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: passCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'Nueva contraseña (mín. 8 caracteres)',
                    border: OutlineInputBorder(),
                  ),
                ),
              ],
              if (statusMsg.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(statusMsg, style: const TextStyle(fontSize: 12, color: Color(0xFF0065B0))),
              ],
              const SizedBox(height: 14),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFF0065B0)),
                onPressed: () async {
                  final idVal = idCtrl.text.trim();
                  if (idVal.isEmpty) {
                    setModalState(() => statusMsg = 'Ingresa tu número de distribuidora.');
                    return;
                  }
                  try {
                    if (!otpSent) {
                      final r = await widget.api.solicitarRestablecer(idVal);
                      setModalState(() {
                        otpSent = r['success'] == true;
                        statusMsg = (r['message'] ?? r['error'] ?? '').toString();
                      });
                    } else {
                      final r = await widget.api.confirmarRestablecer(idVal, otpCtrl.text.trim(), passCtrl.text);
                      if (r['success'] == true && ctx.mounted) {
                        Navigator.of(ctx).pop();
                        if (mounted) {
                          _distCtrl.text = idVal;
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text((r['message'] ?? 'Contraseña actualizada.').toString())),
                          );
                        }
                      } else {
                        setModalState(() => statusMsg = (r['error'] ?? 'Error al restablecer').toString());
                      }
                    }
                  } catch (e) {
                    setModalState(() => statusMsg = 'Error: $e');
                  }
                },
                child: Text(otpSent ? 'Guardar nueva contraseña' : 'Enviar código de verificación'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0065B0),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Card(
                elevation: 8,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'LanApp Distribuidora',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF0065B0),
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Financiera LanAhora · Acceso Seguro',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                        ),
                        const SizedBox(height: 20),
                        TextFormField(
                          controller: _distCtrl,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Número de Distribuidora',
                            prefixIcon: Icon(Icons.badge_outlined),
                            border: OutlineInputBorder(),
                          ),
                          validator: (v) =>
                              (v == null || v.trim().isEmpty) ? 'Ingresa tu número de distribuidora' : null,
                        ),
                        const SizedBox(height: 14),
                        TextFormField(
                          controller: _passCtrl,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            labelText: 'Contraseña',
                            prefixIcon: const Icon(Icons.lock_outline),
                            border: const OutlineInputBorder(),
                            suffixIcon: IconButton(
                              onPressed: () => setState(() => _obscure = !_obscure),
                              icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                            ),
                          ),
                          validator: (v) => (v == null || v.isEmpty) ? 'Ingresa tu contraseña' : null,
                        ),
                        if (_error != null) ...[
                          const SizedBox(height: 12),
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFF1F2),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: const Color(0xFFFECDD3)),
                            ),
                            child: Text(
                              _error!,
                              style: const TextStyle(color: Color(0xFFBE123C), fontSize: 12),
                            ),
                          ),
                        ],
                        const SizedBox(height: 18),
                        FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: const Color(0xFF0065B0),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          onPressed: _loading ? null : _submit,
                          child: _loading
                              ? const SizedBox(
                                  height: 18,
                                  width: 18,
                                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                )
                              : const Text('Iniciar Sesión', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                        const SizedBox(height: 10),
                        TextButton(
                          onPressed: _openResetPasswordSheet,
                          child: const Text('¿Olvidaste tu contraseña? Restablecer'),
                        ),
                        TextButton(
                          onPressed: _openActivationSheet,
                          child: const Text('¿Primera vez? Activar mi cuenta'),
                        ),
                        if (!kReleaseMode && widget.onDemoBypass != null)
                          TextButton(
                            onPressed: widget.onDemoBypass,
                            child: const Text(
                              'Entrar en modo vista previa (solo debug)',
                              style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
