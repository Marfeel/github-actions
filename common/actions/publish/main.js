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
    const isPR = getInput('is-pr');

    if (npmNexusAuth) {
        configureNexusAuth(npmNexusAuth);
        execStep('npm config set strict-ssl false', '🔐Config access to marfeel packages...');
    }

    pointPublishRegistryToCurrentNexus();

    if (isPR === 'true') {
        execStep(
            [
                `npx npm-snapshot ${buildNumber} pr-snapshot`,
                `npm publish --tag canary`
            ],
            '🚀 Publishing 📦 PR Package 📦...'
        );
        return;
    }

    execStep(
        [
            `npx npm-snapshot ${buildNumber} snapshot`,
            `npm publish`
        ],
        '🚀 Publishing 📦 Package 📦...'
    );

} catch (error) {
    setFailed(error.message);
}
