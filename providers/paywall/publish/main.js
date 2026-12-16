const {
    getInput,
    execStep,
    setFailed,
    configureNexusAuth,
    pointPublishRegistryToCurrentNexus
} = require('../../../utils');

try {
    const npmNexusAuth = getInput('nexus-token');
    const buildNumber = getInput('build-number');

    if (npmNexusAuth) {
        configureNexusAuth(npmNexusAuth);
        execStep('npm config set strict-ssl false', '🔐Config access to marfeel packages...');
    }

    pointPublishRegistryToCurrentNexus();

    execStep(
        [
            `npx npm-snapshot ${buildNumber} snapshot`,
            `npm publish`
        ],
        '🚀 Publishing Paywall 📦 Package 📦...'
    );

} catch (error) {
    setFailed(error.message);
}
