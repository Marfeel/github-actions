const {
    getInput,
    execStep,
    setFailed,
    configureNexusAuth,
    pointPublishRegistryToCurrentNexus
} = require('../../../utils');

try {
    const ghToken = getInput('gh-token');
    const npmNexusAuth = getInput('nexus-token');
    const buildNumber = getInput('build-number');

    const userEmail = 'tech@marfeel.com';
    const userName = 'Widget Provider';

    if (npmNexusAuth) {
        configureNexusAuth(npmNexusAuth);
        execStep('npm config set strict-ssl false', '🔐Config access to marfeel packages...');
    }

    execStep(
        [
            `git config --local user.email '${userEmail}'`,
            `git config --local user.name '${userName}'`,
            `npx provider-cli docs:publish --gh-token ${ghToken}`
        ],
        '🚀Publishing widget 🕹Catalog🕹...'
    );

    pointPublishRegistryToCurrentNexus();

    execStep(
        [
            `npx npm-snapshot ${buildNumber} snapshot`,
            `npm publish`
        ],
        '🚀Publishing widget 📦Package📦...'
    );

} catch (error) {
    setFailed(error.message);
}