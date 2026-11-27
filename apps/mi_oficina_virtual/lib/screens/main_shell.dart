import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../services/oficina_api_service.dart';
import '../theme/ballast_theme.dart';
import 'login_screen.dart';

class OficinaMainShell extends StatefulWidget {
  const OficinaMainShell({super.key, required this.api});

  final OficinaApiService api;

  @override
  State<OficinaMainShell> createState() => _OficinaMainShellState();
}

class _OficinaMainShellState extends State<OficinaMainShell> {
  int _tabIndex = 0;
  bool _loading = true;
  final _mxn = NumberFormat.currency(locale: 'es_MX', symbol: '\$');

  Map<String, dynamic> _kpis = {};
  List<dynamic> _topDvs = [];
  List<dynamic> _cartera = [];
  List<dynamic> _colocacion = [];
  List<dynamic> _cortes = [];
  List<dynamic> _tiposGestion = [];

  String _aging = 'ALL';
  String _search = '';

  // Visita GPS state
  final _dvCtrl = TextEditingController();
  final _promesaCtrl = TextEditingController();
  final _obsCtrl = TextEditingController();
  int _tipoGestionId = 1;
  double _lat = 25.4232;
  double _lng = -101.0053;
  String? _lastQrFolio;

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  @override
  void dispose() {
    _dvCtrl.dispose();
    _promesaCtrl.dispose();
    _obsCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        widget.api.fetchResource('dashboard'),
        widget.api.fetchResource('cartera'),
        widget.api.fetchResource('colocacion'),
        widget.api.fetchResource('cortes'),
      ]);
      if (!mounted) return;
      setState(() {
        _kpis = (results[0]['kpis'] as Map<String, dynamic>?) ?? {};
        _topDvs = (results[0]['topDistribuidores'] as List<dynamic>?) ?? [];
        _tiposGestion = (results[0]['tiposGestion'] as List<dynamic>?) ?? [];
        _cartera = (results[1]['cartera'] as List<dynamic>?) ?? [];
        _colocacion = (results[2]['colocacion'] as List<dynamic>?) ?? [];
        _cortes = (results[3]['cortes'] as List<dynamic>?) ?? [];
        if (_dvCtrl.text.isEmpty && _cartera.isNotEmpty) {
          _dvCtrl.text = '${_cartera.first['noDist']}';
        }
      });
    } catch (_) {
      // Mantiene estado actual o redirige si expiró token
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _captureGps() async {
    try {
      final perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.always || perm == LocationPermission.whileInUse) {
        final pos = await Geolocator.getCurrentPosition();
        if (!mounted) return;
        setState(() {
          _lat = pos.latitude;
          _lng = pos.longitude;
        });
      }
    } catch (_) {}
  }

  Future<void> _submitVisita() async {
    final noDist = int.tryParse(_dvCtrl.text.trim()) ?? 0;
    if (noDist <= 0 || _obsCtrl.text.trim().isEmpty) return;
    final res = await widget.api.registrarVisita(
      noDist: noDist,
      tipoGestionId: _tipoGestionId,
      lat: _lat,
      lng: _lng,
      montoPromesa: double.tryParse(_promesaCtrl.text.trim()) ?? 0,
      observaciones: _obsCtrl.text.trim(),
    );
    if (!mounted) return;
    setState(() {
      _lastQrFolio = res['visita']?['folioQr']?.toString();
      _obsCtrl.clear();
      _promesaCtrl.clear();
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res['offlineQueued'] == true
              ? 'Guardada en cola offline cifrada ($_lastQrFolio)'
              : 'Visita registrada en PostgreSQL ($_lastQrFolio)',
        ),
      ),
    );
  }

  Future<void> _handleLogout() async {
    await widget.api.logout();
    if (!mounted) return;
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => OficinaLoginScreen(api: widget.api)),
      (_) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final screens = [
      _buildDashboardTab(),
      _buildCarteraTab(),
      _buildVisitaTab(),
      _buildColocacionCortesTab(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Mi Oficina Virtual', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
            Text('SystemCore_LH · Ballast 2026', style: TextStyle(fontSize: 10, color: BallastColors.textMuted)),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Sincronizar visitas offline',
            icon: const Icon(Icons.cloud_upload_outlined, color: BallastColors.royalBlue),
            onPressed: () async {
              final n = await widget.api.syncPendingOfflineVisits();
              if (!context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(n > 0 ? '$n visita(s) offline sincronizadas.' : 'Sin visitas pendientes.')),
              );
            },
          ),
          IconButton(
            tooltip: 'Cerrar sesión segura',
            icon: const Icon(Icons.logout, color: BallastColors.rose),
            onPressed: _handleLogout,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: BallastColors.royalBlue))
          : RefreshIndicator(onRefresh: _loadAll, child: screens[_tabIndex]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        onDestinationSelected: (i) => setState(() => _tabIndex = i),
        backgroundColor: Colors.white,
        indicatorColor: const Color(0xFFDBEAFE),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_outlined), selectedIcon: Icon(Icons.dashboard, color: BallastColors.navyPrimary), label: 'Inicio'),
          NavigationDestination(icon: Icon(Icons.account_balance_wallet_outlined), selectedIcon: Icon(Icons.account_balance_wallet, color: BallastColors.navyPrimary), label: 'Cartera'),
          NavigationDestination(icon: Icon(Icons.location_on_outlined), selectedIcon: Icon(Icons.location_on, color: BallastColors.navyPrimary), label: 'Visita GPS'),
          NavigationDestination(icon: Icon(Icons.bar_chart_outlined), selectedIcon: Icon(Icons.bar_chart, color: BallastColors.navyPrimary), label: 'Coloc/Cortes'),
        ],
      ),
    );
  }

  Widget _buildDashboardTab() {
    final saldoTotal = (_kpis['saldoTotalCartera'] as num?)?.toDouble() ?? 0;
    final saldoVencido = (_kpis['saldoVencido'] as num?)?.toDouble() ?? 0;
    final saldoRiesgo = (_kpis['saldoEnRiesgo'] as num?)?.toDouble() ?? 0;
    final maxSaldo = _topDvs.fold<double>(1, (m, e) {
      final s = (e['saldoActual'] as num?)?.toDouble() ?? 0;
      return s > m ? s : m;
    });

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [BallastColors.navyPrimary, BallastColors.royalBlue]),
            borderRadius: BorderRadius.circular(22),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('CARTERA ACTIVA TOTAL', style: TextStyle(color: Color(0xFFBFDBFE), fontSize: 10, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(_mxn.format(saldoTotal), style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w900)),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _kpiChip('DVs Activas', '${_kpis['distribuidorasActivas'] ?? 0}', Colors.white),
                  _kpiChip('En Mora', '${_kpis['distribuidorasEnMora'] ?? 0}', BallastColors.goldAccent),
                  _kpiChip('Recup.', '${_kpis['porcentajeRecuperacion'] ?? 0}%', const Color(0xFF6EE7B7)),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _metricCard('Saldo Atrasado', _mxn.format(saldoVencido), BallastColors.rose)),
            const SizedBox(width: 10),
            Expanded(child: _metricCard('Saldo en Riesgo', _mxn.format(saldoRiesgo), BallastColors.amber)),
          ],
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Top Distribuidoras', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                ..._topDvs.map((d) {
                  final s = (d['saldoActual'] as num?)?.toDouble() ?? 0;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(child: Text('#${d['noDist']} ${d['nombre']}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700))),
                            Text(_mxn.format(s), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: BallastColors.royalBlue)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        LinearProgressIndicator(
                          value: (s / maxSaldo).clamp(0.05, 1.0),
                          minHeight: 7,
                          borderRadius: BorderRadius.circular(8),
                          backgroundColor: const Color(0xFFE2E8F0),
                          color: BallastColors.royalBlue,
                        ),
                      ],
                    ),
                  );
                }),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildCarteraTab() {
    final filtered = _cartera.where((c) {
      final d = (c['diasAtraso'] as num?)?.toInt() ?? 0;
      if (_aging == '0' && d != 0) return false;
      if (_aging == '1-30' && (d < 1 || d > 30)) return false;
      if (_aging == '31+' && d <= 30) return false;
      if (_search.isNotEmpty) {
        final q = _search.toLowerCase();
        return '${c['noDist']} ${c['nombreDistribuidor']} ${c['sucursal']}'.toLowerCase().contains(q);
      }
      return true;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              TextField(
                onChanged: (v) => setState(() => _search = v),
                decoration: const InputDecoration(
                  hintText: 'Buscar #DV, nombre o sucursal...',
                  prefixIcon: Icon(Icons.search, size: 18),
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: ['ALL', '0', '1-30', '31+'].map((a) {
                  final active = _aging == a;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: ChoiceChip(
                        label: Text(a == 'ALL' ? 'Todas' : '${a}d', style: TextStyle(fontSize: 11, color: active ? Colors.white : BallastColors.textPrimary)),
                        selected: active,
                        selectedColor: BallastColors.royalBlue,
                        onSelected: (_) => setState(() => _aging = a),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: filtered.length,
            separatorBuilder: (_, __) => const SizedBox(height: 8),
            itemBuilder: (_, idx) {
              final c = filtered[idx];
              final dias = (c['diasAtraso'] as num?)?.toInt() ?? 0;
              return Card(
                child: ListTile(
                  title: Text('#${c['noDist']} ${c['nombreDistribuidor']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800)),
                  subtitle: Text('${c['sucursal']} · ${c['coordinador']}', style: const TextStyle(fontSize: 11)),
                  trailing: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(_mxn.format((c['saldoActual'] as num?)?.toDouble() ?? 0), style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
                      Text(
                        dias > 0 ? '$dias días mora' : 'Al corriente',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: dias > 0 ? BallastColors.rose : BallastColors.emerald),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildVisitaTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Registrar Visita de Gestoría (GPS + QR)', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
                const SizedBox(height: 12),
                TextField(
                  controller: _dvCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'No. Distribuidora'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<int>(
                  initialValue: _tipoGestionId,
                  decoration: const InputDecoration(labelText: 'Tipo de Gestión'),
                  items: (_tiposGestion.isNotEmpty
                          ? _tiposGestion
                          : [
                              {'id': 1, 'nombre': 'Visita Domiciliaria DV'},
                              {'id': 2, 'nombre': 'Promesa de Pago'},
                            ])
                      .map((t) => DropdownMenuItem<int>(value: (t['id'] as num).toInt(), child: Text('${t['nombre']}')))
                      .toList(),
                  onChanged: (v) => setState(() => _tipoGestionId = v ?? 1),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _promesaCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Monto Promesa de Pago (Opcional)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _obsCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Observaciones de la Visita'),
                ),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('GPS: ${_lat.toStringAsFixed(4)}, ${_lng.toStringAsFixed(4)}', style: const TextStyle(fontSize: 11, color: BallastColors.textMuted)),
                    TextButton.icon(onPressed: _captureGps, icon: const Icon(Icons.my_location, size: 16), label: const Text('Actualizar GPS')),
                  ],
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: _submitVisita,
                  style: FilledButton.styleFrom(backgroundColor: BallastColors.navyPrimary, padding: const EdgeInsets.symmetric(vertical: 14)),
                  icon: const Icon(Icons.qr_code_2),
                  label: const Text('Guardar Visita y Generar QR'),
                ),
              ],
            ),
          ),
        ),
        if (_lastQrFolio != null) ...[
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  const Text('Comprobante QR de Visita', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
                  const SizedBox(height: 12),
                  QrImageView(data: _lastQrFolio!, version: QrVersions.auto, size: 160),
                  const SizedBox(height: 8),
                  Text(_lastQrFolio!, style: const TextStyle(fontWeight: FontWeight.w800, color: BallastColors.royalBlue)),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildColocacionCortesTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('Colocación Reciente por Distribuidora', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900)),
        const SizedBox(height: 8),
        ..._colocacion.take(12).map((c) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text('#${c['noDist']} ${c['nombreDistribuidor']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                subtitle: Text('${c['sucursal']} · ${c['canjesColocados']} canjes', style: const TextStyle(fontSize: 11)),
                trailing: Text(_mxn.format((c['colocado'] as num?)?.toDouble() ?? 0), style: const TextStyle(fontWeight: FontWeight.w900, color: BallastColors.royalBlue)),
              ),
            )),
        const SizedBox(height: 14),
        const Text('Recuperación por Corte', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w900)),
        const SizedBox(height: 8),
        ..._cortes.take(12).map((c) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text('#${c['noDist']} ${c['nombreDistribuidor']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                subtitle: Text('Cobrar: ${_mxn.format((c['porCobrar'] as num?)?.toDouble() ?? 0)}', style: const TextStyle(fontSize: 11)),
                trailing: Text('${c['recuperacionPorcentaje']}%', style: const TextStyle(fontWeight: FontWeight.w900, color: BallastColors.emerald)),
              ),
            )),
      ],
    );
  }

  Widget _kpiChip(String label, String value, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(color: Color(0xFFBFDBFE), fontSize: 10)),
        Text(value, style: TextStyle(color: color, fontSize: 16, fontWeight: FontWeight.w900)),
      ],
    );
  }

  Widget _metricCard(String title, String value, Color color) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: BallastColors.textMuted)),
            const SizedBox(height: 4),
            Text(value, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: color)),
          ],
        ),
      ),
    );
  }
}
