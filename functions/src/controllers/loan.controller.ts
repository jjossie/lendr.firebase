import {https} from "firebase-functions";
import {
  LoanInputValidated,
  loanInputSchema,
  LoanModelValidated,
  LoanStatusValidated
} from "../models/loan.model";
import {FieldValue, getFirestore, Timestamp} from "firebase-admin/firestore";
import {ToolPreviewValidated} from "../models/tool.model";
import {hydrateTool} from "./tool.controller";
import {HttpsError} from "firebase-functions/v2/https";
import {getRelationByUid} from "./relation.controller";

export const createLoan = https.onCall(async (req) => {
  const db = getFirestore();
  // Get the requesting User
  if (!req.auth || !req.auth.uid) {
    throw new HttpsError("unauthenticated", "User not logged in 🫥");
  }

  const uid = req.auth.uid;

  const parsedLoan = loanInputSchema.safeParse(req.data);
  if (!parsedLoan.success) {
    throw new HttpsError("invalid-argument", "Invalid loan data", parsedLoan.error);
  }
  const loanInput = parsedLoan.data;

  const relation = await getRelationByUid(loanInput.lenderUid, loanInput.borrowerUid);
  if (!relation) {
    throw new HttpsError("not-found", `No relation found between ${loanInput.lenderUid} and ${loanInput.borrowerUid}`);
  }

  // Check for existing loans
  const loansRef = db.collection(`relations/${relation.id}/loans`);
  const existingLoansQuery = loansRef
    .where("toolId", "==", loanInput.toolId)
    .where("borrowerUid", "==", loanInput.borrowerUid)
    .where("lenderUid", "==", loanInput.lenderUid)
    .where("status", "in", ["inquired", "loanRequested", "loaned", "returnRequested"]);

  const existingLoansSnapshot = await existingLoansQuery.get();

  if (!existingLoansSnapshot.empty) {
    // If an active loan already exists, return it
    const existingLoan = existingLoansSnapshot.docs[0].data() as LoanModelValidated;
    return existingLoan;
  }

  // Hydrate the loan
  const inquiryDate = FieldValue.serverTimestamp() as Timestamp;
  const status: LoanStatusValidated = "inquired";
  const toolPreview = await hydrateTool(loanInput.toolId) as ToolPreviewValidated;
  const id = loansRef.doc().id

  const newLoanDoc: LoanModelValidated = {
    ...loanInput,
    id,
    tool: toolPreview,
    inquiryDate: inquiryDate,
    status: status,
  };

  // Write the validated, hydrated loan to Firestore
  try {
    await loansRef.doc(id).set(newLoanDoc);
    return newLoanDoc;
  } catch (e) {
    throw new HttpsError("aborted", `Something went wrong writing to Firestore: ${e.message}`);
  }
});
