const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withGoogleMapsApiKey(config) {
    return withAndroidManifest(config, async (config) => {
        const androidManifest = config.modResults;
        const application = androidManifest.manifest.application[0];

        // Check if it already exists to avoid duplicates
        const hasMetaData = application['meta-data']?.some(
            (meta) => meta.$['android:name'] === 'com.google.android.geo.API_KEY'
        );

        if (!hasMetaData) {
            application['meta-data'] = application['meta-data'] || [];
            application['meta-data'].push({
                $: {
                    'android:name': 'com.google.android.geo.API_KEY',
                    'android:value': process.env.GOOGLE_MAPS_API_KEY || 'AIzaSyBCNr5l7JmbThK8HWS6ha0RoI_WKbBbNuM',
                },
            });
        }

        return config;
    });
};