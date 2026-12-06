module.exports = function (api) {
    api.cache(true);

    const plugins = [];

    // Only remove console statements in production builds
    // This keeps your console logs working while you are developing!
    if (process.env.NODE_ENV === 'production') {
        plugins.push('transform-remove-console');
    }

    return {
        presets: ['babel-preset-expo'],
        plugins,
    };
};