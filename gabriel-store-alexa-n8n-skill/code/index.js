const express = require('express');
const { ExpressAdapter } = require('ask-sdk-express-adapter');
const Alexa = require('ask-sdk-core');
const axios = require('axios');

const N8N_URL = process.env.N8N_URL;
if (!N8N_URL) {
    console.error('Missing required env var: N8N_URL');
    process.exit(1);
}

const HelloWorldIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'HelloWorldIntent';
    },
    async handle(handlerInput) {
        const slotValue = Alexa.getSlotValue(handlerInput.requestEnvelope, 'CatchAll');
        
        let speakOutput = 'Não consegui falar com o n8n.';
        try {
            const { data } = await axios.post(N8N_URL, {
                catchAll: slotValue,
                userId: handlerInput.requestEnvelope.session.user.userId,
                timestamp: new Date().toISOString()
            }, { timeout: 3500 });
            speakOutput = (data && data.speak) || speakOutput;
        } catch (error) {
            console.error('Error forwarding to n8n:', error.message);
        }

        return handlerInput.responseBuilder
            .speak(speakOutput)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        const speakOutput = 'Olá! Diga alguma coisa para o HelloWorld com o CatchAll.';
        return handlerInput.responseBuilder
            .speak(speakOutput)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() {
        return true;
    },
    handle(handlerInput, error) {
        console.error(`Error handled: ${error.message}`);
        return handlerInput.responseBuilder
            .speak('Desculpe, ocorreu um erro.')
            .getResponse();
    }
};

const skillBuilder = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        HelloWorldIntentHandler
    )
    .addErrorHandlers(ErrorHandler);

const skill = skillBuilder.create();
const adapter = new ExpressAdapter(skill, false, false);

const app = express();
app.post('/api/alexa', adapter.getRequestHandlers());

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alexa skill webhook server running on port ${PORT}`);
});
