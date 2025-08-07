/**
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */


// Initialize the Firebase App before doing anything else
import {initializeApp} from "firebase-admin/app";

initializeApp();


// Export functions from this module
export {chatMessageNotification} from "./chatMessageNotification";
export {algoliaTransformOnIndex} from "./algoliaTransformOnIndex";
import {createLoan} from "./controllers/loan.controller";

export {validateTool} from "./validateTool";
export {validateRelation} from "./validateRelation";
export {validateTool_TEST} from "./validateTool_TEST";
export {acceptHandoff, startHandoff} from "./handoff"; // TODO add requestReturn
export {onUserCreate} from "./authentication";

export const loan = {
  create: createLoan,
};