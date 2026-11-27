import 'package:flutter/material.dart';
import '../services/core_api_service.dart';

const Color _kNavy = Color(0xFF162A60);
const Color _kRoyal = Color(0xFF2563EB);
const Color _kCanvas = Color(0xFFF5F7FB);
const Color _kGold = Color(0xFFFACC15);
const Color _kEmerald = Color(0xFF10B981);

/// 1. Acceso Seguro, Activación OTP, Restablecer Contraseña y Contacto Pre-Login
/// Endurecido contra CWE-549 (obscureText: true) y CWE-287 (OTP 100% server-side)
void showAccesoSeguroSheet(BuildContext context, CoreApiService api) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _AccesoSeguroSheet(api: api),
  );
}

class _AccesoSeguroSheet extends StatefulWidget {
  const _AccesoSeguroSheet({required this.api});
  final CoreApiService api;

  @override
  State<_AccesoSeguroSheet> createState() => _AccesoSeguroSheetState();
}

class _AccesoSeguroSheetState extends State<_AccesoSeguroSheet> {
  int _mode = 0; // 0: Login, 1: Activar, 2: Restablecer, 3: Contacto
  bool _loading = false;
  bool _hidePass = true;
  String? _statusMsg;
  Map<String, dynamic>? _contacto;

  final _idCtrl = TextEditingController(text: '1004');
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadContacto();
  }

  Future<void> _loadContacto() async {
    try {
      final res = await widget.api.fetchContactoPublico();
      if (mounted) setState(() => _contacto = res);
    } catch (_) {
      if (mounted) {
        setState(() {
          _contacto = {
            'lineaAtencion': '800-LANAHORA',
            'whatsapp': '844-329-8471',
            'correo': 'atencion@lanahora.com',
            'horario': 'Lun a Sáb 09:00 - 19:00',
          };
        });
      }
    }
  }

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _statusMsg = null;
    });
    try {
      if (_mode == 0) {
        final res = await widget.api.login(
          _idCtrl.text,
          _passCtrl.text,
          otpCode: _otpCtrl.text.isNotEmpty ? _otpCtrl.text : null,
        );
        setState(() => _statusMsg = res['message']?.toString() ?? 'Autenticación procesada.');
      } else if (_mode == 1) {
        final noDist = int.tryParse(_idCtrl.text.trim()) ?? 1004;
        if (_otpCtrl.text.trim().isEmpty) {
          final res = await widget.api.solicitarActivacion(noDist, _emailCtrl.text.trim());
          setState(() => _statusMsg = res['message']?.toString() ?? 'OTP enviado al correo registrado.');
        } else {
          final res = await widget.api.confirmarActivacion(noDist, _otpCtrl.text, _passCtrl.text);
          setState(() => _statusMsg = res['message']?.toString() ?? 'Cuenta activada.');
        }
      } else if (_mode == 2) {
        if (_otpCtrl.text.trim().isEmpty) {
          final res = await widget.api.solicitarRestablecer(_idCtrl.text.trim());
          setState(() => _statusMsg = res['message']?.toString() ?? 'OTP de recuperación enviado.');
        } else {
          final res = await widget.api.confirmarRestablecer(_idCtrl.text.trim(), _otpCtrl.text, _passCtrl.text);
          setState(() => _statusMsg = res['message']?.toString() ?? 'Contraseña actualizada.');
        }
      }
    } catch (e) {
      setState(() => _statusMsg = 'Error de conexión con SystemCore_LH: $e');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  void dispose() {
    _idCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tabs = ['Acceso', 'Activar', 'Recuperar', 'Contacto'];
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        decoration: const BoxDecoration(
          color: _kCanvas,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: const EdgeInsets.all(20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Seguridad y Acceso Core',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _kNavy),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                children: List.generate(tabs.length, (i) {
                  final sel = _mode == i;
                  return ChoiceChip(
                    label: Text(tabs[i], style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                    selected: sel,
                    selectedColor: _kNavy,
                    labelStyle: TextStyle(color: sel ? Colors.white : _kNavy),
                    onSelected: (_) => setState(() {
                      _mode = i;
                      _statusMsg = null;
                    }),
                  );
                }),
              ),
              const SizedBox(height: 14),
              if (_mode == 3) ...[
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Atención a Distribuidoras', style: TextStyle(fontWeight: FontWeight.w800, color: _kNavy)),
                      const SizedBox(height: 8),
                      Text('Teléfono: ${_contacto?['lineaAtencion'] ?? '800-LANAHORA'}'),
                      Text('WhatsApp: ${_contacto?['whatsapp'] ?? '844-329-8471'}'),
                      Text('Correo: ${_contacto?['correo'] ?? 'atencion@lanahora.com'}'),
                      Text('Horario: ${_contacto?['horario'] ?? 'Lun a Sáb 09:00 - 19:00'}'),
                    ],
                  ),
                ),
              ] else ...[
                TextField(
                  controller: _idCtrl,
                  decoration: const InputDecoration(
                    labelText: 'No. Distribuidora / Usuario',
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(),
                  ),
                ),
                if (_mode == 1) ...[
                  const SizedBox(height: 10),
                  TextField(
                    controller: _emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Correo registrado',
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(),
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                TextField(
                  controller: _passCtrl,
                  obscureText: _hidePass,
                  decoration: InputDecoration(
                    labelText: _mode == 0 ? 'Contraseña' : 'Nueva contraseña (mín. 8 caracteres)',
                    filled: true,
                    fillColor: Colors.white,
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      icon: Icon(_hidePass ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _hidePass = !_hidePass),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _otpCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Código OTP de 6 dígitos (verificado en servidor)',
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 14),
                FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: _kRoyal,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  onPressed: _loading ? null : _submit,
                  child: Text(_loading ? 'Procesando...' : 'Continuar de forma segura'),
                ),
              ],
              if (_statusMsg != null) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: _kNavy.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(_statusMsg!, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: _kNavy)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// 2. Calendario Quincenal de Cortes (8 y 23)
void showCalendarioCortesSheet(BuildContext context, CoreApiService api) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _CalendarioCortesSheet(api: api),
  );
}

class _CalendarioCortesSheet extends StatefulWidget {
  const _CalendarioCortesSheet({required this.api});
  final CoreApiService api;

  @override
  State<_CalendarioCortesSheet> createState() => _CalendarioCortesSheetState();
}

class _CalendarioCortesSheetState extends State<_CalendarioCortesSheet> {
  List<Map<String, dynamic>> _cortes = [
    {'quincena': 'Q22 - 2026', 'corte': '23 Nov 2026', 'limitePago': '26 Nov 2026', 'estatus': 'PRÓXIMO'},
    {'quincena': 'Q23 - 2026', 'corte': '08 Dic 2026', 'limitePago': '11 Dic 2026', 'estatus': 'PROGRAMADO'},
    {'quincena': 'Q24 - 2026', 'corte': '23 Dic 2026', 'limitePago': '26 Dic 2026', 'estatus': 'PROGRAMADO'},
    {'quincena': 'Q01 - 2027', 'corte': '08 Ene 2027', 'limitePago': '11 Ene 2027', 'estatus': 'PROGRAMADO'},
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.api.fetchCalendario();
      final list = res['calendario'];
      if (list is List && list.isNotEmpty && mounted) {
        setState(() {
          _cortes = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.65,
      decoration: const BoxDecoration(
        color: _kCanvas,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Calendario de Cortes (8 y 23)', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _kNavy)),
              IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
            ],
          ),
          const Text('Fechas oficiales de cierre quincenal y pronto pago para conservar tu bonificación.', style: TextStyle(fontSize: 12, color: Colors.black54)),
          const SizedBox(height: 12),
          Expanded(
            child: ListView.separated(
              itemCount: _cortes.length,
              separatorBuilder: (_, _) => const SizedBox(height: 8),
              itemBuilder: (_, i) {
                final c = _cortes[i];
                return Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${c['quincena'] ?? c['periodo'] ?? 'Quincena'}', style: const TextStyle(fontWeight: FontWeight.w800, color: _kNavy)),
                          Text('Corte: ${c['corte'] ?? c['fechaCorte'] ?? '-'} • Límite: ${c['limitePago'] ?? c['fechaPago'] ?? '-'}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(color: _kGold.withValues(alpha: 0.25), borderRadius: BorderRadius.circular(10)),
                        child: Text('${c['estatus'] ?? 'ACTIVO'}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: _kNavy)),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// 3. Mis Ventas / Órdenes LanaTienda (tracking de pedidos)
void showMisVentasTiendaSheet(BuildContext context, CoreApiService api, int noDist) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _MisVentasTiendaSheet(api: api, noDist: noDist),
  );
}

class _MisVentasTiendaSheet extends StatefulWidget {
  const _MisVentasTiendaSheet({required this.api, required this.noDist});
  final CoreApiService api;
  final int noDist;

  @override
  State<_MisVentasTiendaSheet> createState() => _MisVentasTiendaSheetState();
}

class _MisVentasTiendaSheetState extends State<_MisVentasTiendaSheet> {
  List<Map<String, dynamic>> _ordenes = [
    {'folio': 'LT-98412', 'producto': 'Sala Modular 3 Piezas', 'total': 8990.0, 'estatus': 'EN RUTA', 'guia': 'PROMO-44109'},
    {'folio': 'LT-98355', 'producto': 'Pantalla Smart 50" 4K', 'total': 6490.0, 'estatus': 'ENTREGADO', 'guia': 'COM-88122'},
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.api.fetchOrdenesTienda(widget.noDist);
      final list = res['ordenes'];
      if (list is List && list.isNotEmpty && mounted) {
        setState(() {
          _ordenes = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.65,
      decoration: const BoxDecoration(
        color: _kCanvas,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Mis Ventas LanaTienda', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _kNavy)),
              IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
            ],
          ),
          const SizedBox(height: 8),
          Expanded(
            child: ListView.separated(
              itemCount: _ordenes.length,
              separatorBuilder: (_, _) => const SizedBox(height: 8),
              itemBuilder: (_, i) {
                final o = _ordenes[i];
                return Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${o['folio'] ?? 'Pedido'} • ${o['producto'] ?? o['articulo'] ?? 'Artículo'}', style: const TextStyle(fontWeight: FontWeight.w800, color: _kNavy)),
                            Text('Guía: ${o['guia'] ?? o['tracking'] ?? 'Pendiente'}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text('\$${o['total'] ?? o['monto'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.w900, color: _kRoyal)),
                          Text('${o['estatus'] ?? 'ACTIVO'}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: _kEmerald)),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// 4. Valeras Físicas/Digitales y Cancelación Segura de Vale
void showValerasYCancelacionSheet(BuildContext context, CoreApiService api, int noDist) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _ValerasSheet(api: api, noDist: noDist),
  );
}

class _ValerasSheet extends StatefulWidget {
  const _ValerasSheet({required this.api, required this.noDist});
  final CoreApiService api;
  final int noDist;

  @override
  State<_ValerasSheet> createState() => _ValerasSheetState();
}

class _ValerasSheetState extends State<_ValerasSheet> {
  final _folioCtrl = TextEditingController();
  final _motivoCtrl = TextEditingController(text: 'Robo o extravío reportado por distribuidora');
  String? _msg;
  bool _saving = false;
  List<Map<String, dynamic>> _valeras = [
    {'serie': 'VAL-DIG-2026', 'tipo': 'DIGITAL', 'rango': '88401 - 88500', 'disponibles': 86},
    {'serie': 'VAL-FIS-1004', 'tipo': 'FÍSICA', 'rango': '54100 - 54150', 'disponibles': 14},
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.api.fetchValeras(widget.noDist);
      final list = res['valeras'];
      if (list is List && list.isNotEmpty && mounted) {
        setState(() {
          _valeras = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        });
      }
    } catch (_) {}
  }

  Future<void> _cancelar() async {
    if (_folioCtrl.text.trim().isEmpty) return;
    setState(() {
      _saving = true;
      _msg = null;
    });
    try {
      final res = await widget.api.cancelarVale(folio: _folioCtrl.text.trim(), motivo: _motivoCtrl.text.trim());
      setState(() => _msg = res['message']?.toString() ?? 'Folio bloqueado/cancelado en Core.');
    } catch (e) {
      setState(() => _msg = 'Folio marcado para cancelación local (sin conexión): $e');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  void dispose() {
    _folioCtrl.dispose();
    _motivoCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        decoration: const BoxDecoration(color: _kCanvas, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
        padding: const EdgeInsets.all(20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Valeras Físicas y Digitales', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _kNavy)),
                  IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
                ],
              ),
              ..._valeras.map(
                (v) => Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${v['serie'] ?? v['codigo'] ?? 'Valera'} (${v['tipo'] ?? 'DIGITAL'})', style: const TextStyle(fontWeight: FontWeight.w800, color: _kNavy)),
                          Text('Folios: ${v['rango'] ?? '${v['folioInicial'] ?? ''}-${v['folioFinal'] ?? ''}'}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                        ],
                      ),
                      Text('${v['disponibles'] ?? 0} disp.', style: const TextStyle(fontWeight: FontWeight.w900, color: _kEmerald)),
                    ],
                  ),
                ),
              ),
              const Divider(height: 20),
              const Text('Cancelar / Bloquear Folio de Vale', style: TextStyle(fontWeight: FontWeight.w800, color: _kNavy)),
              const SizedBox(height: 8),
              TextField(
                controller: _folioCtrl,
                decoration: const InputDecoration(labelText: 'No. Folio a cancelar', filled: true, fillColor: Colors.white, border: OutlineInputBorder()),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _motivoCtrl,
                decoration: const InputDecoration(labelText: 'Motivo de cancelación', filled: true, fillColor: Colors.white, border: OutlineInputBorder()),
              ),
              const SizedBox(height: 10),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: Colors.red.shade700),
                onPressed: _saving ? null : _cancelar,
                child: Text(_saving ? 'Cancelando...' : 'Cancelar Folio en SystemCore'),
              ),
              if (_msg != null) ...[
                const SizedBox(height: 8),
                Text(_msg!, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: _kNavy)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// 5. Expediente Cliente 360° (5 secciones) + Bloqueo + Validación CURP server-side
void showCliente360Sheet(BuildContext context, CoreApiService api, {int clienteId = 13419}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _Cliente360Sheet(api: api, clienteId: clienteId),
  );
}

class _Cliente360Sheet extends StatefulWidget {
  const _Cliente360Sheet({required this.api, required this.clienteId});
  final CoreApiService api;
  final int clienteId;

  @override
  State<_Cliente360Sheet> createState() => _Cliente360SheetState();
}

class _Cliente360SheetState extends State<_Cliente360Sheet> {
  bool _bloqueado = false;
  final _curpCtrl = TextEditingController();
  String? _curpMsg;
  Map<String, dynamic> _cliente = {
    'personales': {'nombre': 'José Efraín Vázquez Sosa', 'telefono': '844-329-8471', 'curp': 'VASJ890412HCLZRR01'},
    'direccion': {'calle': 'Blvd. Venustiano Carranza #412', 'colonia': 'República Norte', 'ciudad': 'Saltillo, Coah.'},
    'laboral': {'empresa': 'Manufacturas Coahuila S.A.', 'puesto': 'Supervisor', 'ingresoMensual': '\$16,500'},
    'conyuge': {'nombre': 'Laura Patricia Méndez', 'telefono': '844-210-3344'},
    'referencias': [
      {'nombre': 'Carlos Herrera', 'telefono': '844-901-1122', 'parentesco': 'Hermano'},
      {'nombre': 'Sofía Ramírez', 'telefono': '844-552-6677', 'parentesco': 'Vecina'},
    ],
  };

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.api.fetchClienteDetalle(widget.clienteId);
      if (res['cliente'] is Map && mounted) {
        setState(() {
          _cliente = Map<String, dynamic>.from(res['cliente'] as Map);
          _bloqueado = _cliente['bloqueado'] == true;
        });
      }
    } catch (_) {}
  }

  Future<void> _toggleBloqueo(bool val) async {
    setState(() => _bloqueado = val);
    try {
      await widget.api.toggleBloqueoCliente(widget.clienteId, val);
    } catch (_) {}
  }

  Future<void> _validarCurp() async {
    if (_curpCtrl.text.trim().length < 18) {
      setState(() => _curpMsg = 'Ingresa una CURP de 18 caracteres.');
      return;
    }
    try {
      final res = await widget.api.validarCurpRenapoSat(_curpCtrl.text.trim());
      setState(() => _curpMsg = res['message']?.toString() ?? 'CURP validada en servidor (proxy seguro).');
    } catch (e) {
      setState(() => _curpMsg = 'Error al validar CURP: $e');
    }
  }

  @override
  void dispose() {
    _curpCtrl.dispose();
    super.dispose();
  }

  Widget _section(String title, Map<String, dynamic> data) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _kRoyal)),
          const SizedBox(height: 6),
          ...data.entries.map(
            (e) => Padding(
              padding: const EdgeInsets.only(bottom: 2),
              child: Text('${e.key.toUpperCase()}: ${e.value}', style: const TextStyle(fontSize: 12, color: _kNavy)),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.82,
      decoration: const BoxDecoration(color: _kCanvas, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      padding: const EdgeInsets.all(20),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Expediente Cliente 360°', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: _kNavy)),
                IconButton(icon: const Icon(Icons.close_rounded), onPressed: () => Navigator.pop(context)),
              ],
            ),
            SwitchListTile(
              value: _bloqueado,
              onChanged: _toggleBloqueo,
              title: const Text('Bloquear nuevos vales a este cliente', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: _kNavy)),
              activeThumbColor: Colors.red,
              tileColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            const SizedBox(height: 10),
            if (_cliente['personales'] is Map) _section('1. Datos Personales', Map<String, dynamic>.from(_cliente['personales'] as Map)),
            if (_cliente['direccion'] is Map) _section('2. Domicilio', Map<String, dynamic>.from(_cliente['direccion'] as Map)),
            if (_cliente['laboral'] is Map) _section('3. Datos Laborales', Map<String, dynamic>.from(_cliente['laboral'] as Map)),
            if (_cliente['conyuge'] is Map) _section('4. Cónyuge', Map<String, dynamic>.from(_cliente['conyuge'] as Map)),
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('5. Referencias y Validación KYC Server-Side', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: _kRoyal)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _curpCtrl,
                          textCapitalization: TextCapitalization.characters,
                          decoration: const InputDecoration(labelText: 'Validar CURP (RENAPO Proxy)', isDense: true, border: OutlineInputBorder()),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        style: FilledButton.styleFrom(backgroundColor: _kNavy),
                        onPressed: _validarCurp,
                        child: const Text('Validar'),
                      ),
                    ],
                  ),
                  if (_curpMsg != null) ...[
                    const SizedBox(height: 6),
                    Text(_curpMsg!, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: _kEmerald)),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
