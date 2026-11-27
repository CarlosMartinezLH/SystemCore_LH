import 'package:flutter/material.dart';

/// Design System Oficial LanAhora Ballast 2026 (Alineado con SystemCore_LH Web y LanApp)
class BallastColors {
  static const Color bgCanvas = Color(0xFFF5F7FB);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color navyPrimary = Color(0xFF162A60);
  static const Color royalBlue = Color(0xFF2563EB);
  static const Color goldAccent = Color(0xFFFACC15);
  static const Color emerald = Color(0xFF10B981);
  static const Color rose = Color(0xFFE11D48);
  static const Color amber = Color(0xFFD97706);
  static const Color slateBorder = Color(0xFFE2E8F0);
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textMuted = Color(0xFF64748B);
}

ThemeData buildBallastTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: BallastColors.bgCanvas,
    colorScheme: ColorScheme.fromSeed(
      seedColor: BallastColors.royalBlue,
      primary: BallastColors.navyPrimary,
      secondary: BallastColors.royalBlue,
      surface: BallastColors.surface,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: BallastColors.surface,
      foregroundColor: BallastColors.textPrimary,
      elevation: 0,
      centerTitle: false,
      surfaceTintColor: Colors.transparent,
    ),
    cardTheme: CardThemeData(
      color: BallastColors.surface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: const BorderSide(color: BallastColors.slateBorder),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: BallastColors.bgCanvas,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: BallastColors.slateBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: BallastColors.slateBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: BallastColors.royalBlue, width: 1.5),
      ),
    ),
  );
}
