const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const NEXUS_PUBLISH_PATH = 'nexus/repository/npm-internal/';
const RETIRED_NEXUS_HOSTS = {
    'https://repositories-proxy.mrf.io/': 'https://deprecated-repositories-proxy.mrf.io/',
    'https://repositories.mrf.io/': 'https://deprecated-repositories.mrf.io/'
};
const NEXUS_PUBLISH_HOSTS = ['repositories.mrf.io', 'deprecated-repositories.mrf.io'];

function getInput(name, options) {
    const val = process.env[`INPUT_${name.replace(/ /g, '_').toUpperCase()}`] || '';

    if (options && options.required && !val) {
        throw new Error(`Input required and not supplied: ${name}`);
    }

    return val.trim();
}

function setFailed(message) {
    process.exitCode = 1;
    console.error(message);
}

function execStep(commands, message) {
    console.info(message);
    const execCommand = (command) => execSync(command, {stdio: 'inherit'});
    
    if (Array.isArray(commands)) {
        commands.forEach((command) => execCommand(command));
    } else {
        execCommand(commands);
    }    
    
    console.info('\n');
}

function checkVersionBump() {
    console.info(`Verifying that current version has not been published already.\n`);

    const { name, version } = require(`${process.cwd()}/package.json`);

    let result;
    try {
        result = execSync(`npm view ${name} --json --silent`).toString();
    } catch (error) {
        if (error.stdout) {
            const { error: { code } } = JSON.parse(error.stdout.toString());
            if (code === 'E404') {
                // Package has not been published
                return;
            }
        }

        throw error;
    }
    const { versions } = result ? JSON.parse(result) : { versions: [] };

    if (versions.includes(version)) {
        throw new Error(`ERR Version ${version} already exists. Remember to bump the version:\nERR npm version [<newversion> | major | minor | patch | premajor | preminor | prepatch | prerelease]`);
    }
}

function configureNexusAuth(token) {
    console.info('🔐Config access to marfeel packages...');
    const entries = NEXUS_PUBLISH_HOSTS.map((host) => `//${host}/${NEXUS_PUBLISH_PATH}:_authToken=${token}`);
    fs.appendFileSync(path.join(os.homedir(), '.npmrc'), `\n${entries.join('\n')}\n`);
}

function currentNexusUrl(url) {
    const retired = Object.keys(RETIRED_NEXUS_HOSTS).find((host) => url.startsWith(host));

    return retired ? RETIRED_NEXUS_HOSTS[retired] + url.slice(retired.length) : url;
}

function warnAboutRetiredNexusHosts(file) {
    const filePath = path.resolve(process.cwd(), file);

    if (!fs.existsSync(filePath)) {
        return;
    }

    const retired = Object.keys(RETIRED_NEXUS_HOSTS).filter((host) => fs.readFileSync(filePath, 'utf8').includes(host));

    retired.forEach((host) => {
        console.info(`::warning file=${file}::${file} uses ${host}, which stops serving Nexus. Replace it with ${RETIRED_NEXUS_HOSTS[host]} in ${file}.`);
    });
}

function pointPublishRegistryToCurrentNexus() {
    ['.npmrc', 'package.json', 'package-lock.json'].forEach(warnAboutRetiredNexusHosts);

    const packageJsonPath = path.resolve(process.cwd(), 'package.json');
    const content = fs.readFileSync(packageJsonPath, 'utf8');
    const packageJson = JSON.parse(content);
    const registry = packageJson.publishConfig && packageJson.publishConfig.registry;

    if (typeof registry !== 'string' || currentNexusUrl(registry) === registry) {
        return;
    }

    packageJson.publishConfig.registry = currentNexusUrl(registry);
    const indent = (/^([ \t]+)"/m.exec(content) || [null, 2])[1];
    fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, indent)}\n`);
    console.info(`Publishing to ${packageJson.publishConfig.registry}`);
}

module.exports = {
    getInput,
    setFailed,
    execStep,
	checkVersionBump,
    configureNexusAuth,
    pointPublishRegistryToCurrentNexus
};
