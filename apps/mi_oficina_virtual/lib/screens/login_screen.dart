import 'package:flutter/material.dart';
import '../services/oficina_api_service.dart';
import '../theme/ballast_theme.dart';
import 'main_shell.dart';

class OficinaLoginScreen extends StatefulWidget {
  const OficinaLoginScreen({super.key, required this.api});

  final OficinaApiService api;

  @override
  State<OficinaLoginScreen> createState() => _OficinaLoginScreenState();
}

class _OficinaLoginScreenState extends State<OficinaLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _userCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();
  bool _obscure = true;
  bool _loading = false;
  bool _requiresOtp = false;
  String? _errorMsg;

  @override
  void dispose() {
    _userCtrl.dispose();
    _passCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _errorMsg = null;
    });
    try {
      final res = await widget.api.login(
        identifier: _userCtrl.text,
        password: _passCtrl.text,
        totpCode: _requiresOtp ? _otpCtrl.text : null,
      );
      if (!mounted) return;
      if (res['requires2FA'] == true || res['step'] == '2fa_totp') {
        setState(() => _requiresOtp = true);
      } else if (res['token'] != null || res['success'] == true) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => OficinaMainShell(api: widget.api)),
        );
      } else {
        setState(() => _errorMsg = (res['error'] ?? 'Credenciales inválidas').toString());
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _errorMsg = 'No se pudo conectar a SystemCore_LH. Verifica tu red.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: BallastColors.bgCanvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: BallastColors.navyPrimary,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Column(
                            children: [
                              Icon(Icons.shield_outlined, color: BallastColors.goldAccent, size: 34),
                              SizedBox(height: 6),
                              Text(
                                'Mi Oficina Virtual · LanAhora',
                                style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w800),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'Cobranza, Cartera GPS y Prospección',
                                style: TextStyle(color: Color(0xFFBFDBFE), fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 20),
                        TextFormField(
                          controller: _userCtrl,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(
                            labelText: 'Correo o Usuario Institucional',
                            prefixIcon: Icon(Icons.person_outline, size: 18),
                          ),
                          validator: (v) => (v == null || v.trim().length < 3) ? 'Ingresa tu usuario' : null,
                        ),
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _passCtrl,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            labelText: 'Contraseña',
                            prefixIcon: const Icon(Icons.lock_outline, size: 18),
                            suffixIcon: IconButton(
                              icon: Icon(_obscure ? Icons.visibility_off : Icons.visibility, size: 18),
                              onPressed: () => setState(() => _obscure = !_obscure),
                            ),
                          ),
                          validator: (v) => (v == null || v.length < 6) ? 'Mínimo 6 caracteres' : null,
                        ),
                        if (_requiresOtp) ...[
                          const SizedBox(height: 12),
                          TextFormField(
                            controller: _otpCtrl,
                            keyboardType: TextInputType.number,
                            maxLength: 6,
                            decoration: const InputDecoration(
                              labelText: 'Código OTP de Seguridad (6 dígitos)',
                              prefixIcon: Icon(Icons.pin_outlined, size: 18),
                            ),
                            validator: (v) => (v == null || v.trim().length != 6) ? 'Ingresa los 6 dígitos' : null,
                          ),
                        ],
                        if (_errorMsg != null) ...[
                          const SizedBox(height: 12),
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFF1F2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFFECDD3)),
                            ),
                            child: Text(
                              _errorMsg!,
                              style: const TextStyle(color: BallastColors.rose, fontSize: 12, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                        const SizedBox(height: 18),
                        FilledButton(
                          onPressed: _loading ? null : _submit,
                          style: FilledButton.styleFrom(
                            backgroundColor: BallastColors.royalBlue,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          child: _loading
                              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                              : Text(
                                  _requiresOtp ? 'Verificar OTP e Ingresar' : 'Iniciar Sesión Segura',
                                  style: const TextStyle(fontWeight: FontWeight.w700),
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
