import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class SettingsProvider extends ChangeNotifier {
  ThemeMode _themeMode = ThemeMode.dark;
  late SharedPreferences _prefs;

  ThemeMode get themeMode => _themeMode;

  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
    final mode = _prefs.getString('theme_mode') ?? 'dark';
    _themeMode = mode == 'light'
        ? ThemeMode.light
        : mode == 'system'
            ? ThemeMode.system
            : ThemeMode.dark;
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    _themeMode = mode;
    final key = mode == ThemeMode.light
        ? 'light'
        : mode == ThemeMode.system
            ? 'system'
            : 'dark';
    await _prefs.setString('theme_mode', key);
    notifyListeners();
  }
}
