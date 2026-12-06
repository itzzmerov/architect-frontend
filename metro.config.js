const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 🔧 Tell Metro to recognize 3D model file extensions as valid assets
config.resolver.assetExts.push('glb', 'gltf', 'obj', 'mtl', 'vrx');

// 🔧 Make Metro listen on all network interfaces (0.0.0.0)
config.server = {
    ...config.server,
    host: '0.0.0.0',
    port: 8081,
};

module.exports = config;