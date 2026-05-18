const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const config = getDefaultConfig(__dirname);
const keepAwakeShim = path.resolve(__dirname, 'shims/expo-keep-awake');

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  'expo-keep-awake': keepAwakeShim,
};

module.exports = withNativeWind(config, {
  input: './global.css',
});
