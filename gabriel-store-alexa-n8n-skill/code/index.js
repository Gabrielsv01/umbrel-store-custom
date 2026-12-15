const express = require("express");
const { ExpressAdapter } = require("ask-sdk-express-adapter");
const Alexa = require("ask-sdk-core");
const axios = require("axios");

const N8N_URL = process.env.N8N_URL;
const LAUNCH_MESSAGE = process.env.LAUNCH_MESSAGE || "Olá! Como posso ajudar?";
const ERROR_MESSAGE =
  process.env.ERROR_MESSAGE || "Não consegui falar com o n8n.";
const GENERIC_ERROR_MESSAGE =
  process.env.GENERIC_ERROR_MESSAGE || "Desculpe, ocorreu um erro.";
const REPROMPT_MESSAGE =
  process.env.REPROMPT_MESSAGE || "Posso ajudar em mais alguma coisa?";
const WAIT_MS = Number(process.env.WAIT_MS) || 6500;

if (!N8N_URL) {
  console.error("Missing required env var: N8N_URL");
  process.exit(1);
}

// Palavras/frases que encerram a conversa quando caem dentro do CatchAll
const PARAR =
  /^(pode |por favor )?(parar|pare|para|cancelar|cancela|sair|sai|encerrar|encerra|fechar|chega|tchau|obrigad[oa]|é só isso|só isso|nada|nada mais|mais nada|não|nao|não obrigad[oa]|não preciso|não quero)( por favor)?$/i;

// Fala e avisa a Alexa que a próxima frase inteira vai para o CatchAll
const ouvir = (handlerInput, fala) =>
  handlerInput.responseBuilder
    .speak(fala)
    .reprompt(REPROMPT_MESSAGE)
    .addElicitSlotDirective("CatchAll", {
      name: "HelloWorldIntent",
      confirmationStatus: "NONE",
      slots: { CatchAll: { name: "CatchAll", confirmationStatus: "NONE" } },
    })
    .getResponse();

const encerrar = (handlerInput) =>
  handlerInput.responseBuilder
    .speak("Até logo!")
    .withShouldEndSession(true)
    .getResponse();

// Intent próprio de "parar": a Alexa reconhece sem depender do CatchAll
const PararHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === "IntentRequest" &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === "PararIntent"
    );
  },
  handle: encerrar,
};

const HelloWorldIntentHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === "IntentRequest" &&
      Alexa.getIntentName(handlerInput.requestEnvelope) === "HelloWorldIntent"
    );
  },
  async handle(handlerInput) {
    const slotValue = Alexa.getSlotValue(
      handlerInput.requestEnvelope,
      "CatchAll",
    );

    if (!slotValue) return ouvir(handlerInput, LAUNCH_MESSAGE);
    if (PARAR.test(slotValue.trim().replace(/[.,!?]/g, "")))
      return encerrar(handlerInput);

    let speakOutput = ERROR_MESSAGE;
    try {
      const { data } = await axios.post(
        N8N_URL,
        {
          catchAll: slotValue,
          userId: handlerInput.requestEnvelope.session.user.userId,
          timestamp: new Date().toISOString(),
        },
        { timeout: WAIT_MS },
      );
      speakOutput = (data && data.speak) || speakOutput;
    } catch (error) {
      console.error("Error forwarding to n8n:", error.message);
    }

    return ouvir(handlerInput, speakOutput);
  },
};

const LaunchRequestHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === "LaunchRequest"
    );
  },
  handle(handlerInput) {
    return ouvir(handlerInput, LAUNCH_MESSAGE);
  },
};

const StopHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) === "IntentRequest" &&
      ["AMAZON.StopIntent", "AMAZON.CancelIntent"].includes(
        Alexa.getIntentName(handlerInput.requestEnvelope),
      )
    );
  },
  handle: encerrar,
};

const SessionEndedHandler = {
  canHandle(handlerInput) {
    return (
      Alexa.getRequestType(handlerInput.requestEnvelope) ===
      "SessionEndedRequest"
    );
  },
  handle(handlerInput) {
    return handlerInput.responseBuilder.getResponse();
  },
};

const ErrorHandler = {
  canHandle() {
    return true;
  },
  handle(handlerInput, error) {
    console.error(`Error handled: ${error.message}`);
    return handlerInput.responseBuilder
      .speak(GENERIC_ERROR_MESSAGE)
      .getResponse();
  },
};

const skill = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    LaunchRequestHandler,
    PararHandler,
    StopHandler,
    HelloWorldIntentHandler,
    SessionEndedHandler,
  )
  .addErrorHandlers(ErrorHandler)
  .create();

const adapter = new ExpressAdapter(skill, false, false);

const app = express();
app.post("/api/alexa", adapter.getRequestHandlers());

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Alexa skill webhook server running on port ${PORT}`);
});
