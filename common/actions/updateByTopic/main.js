const {
	getInput,
	execStep,
	setFailed
} = require('../../../utils');

try {
	const topic = getInput('topic');
	const authorization = getInput('token') ? '-H "Authorization: Bearer $INPUT_TOKEN"' : '';

	execStep(
		[
			`curl --request POST https://githubci.mrf.io/api/update-manager/topic ${authorization} -d '${JSON.stringify({ topic })}'`
		],
		`Triggering update manager with topic: ${topic}...`
	)
} catch (error) {
	setFailed(error.message);
}
