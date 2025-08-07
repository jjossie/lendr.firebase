import {NotFoundError} from "../utils/errors";
import {logger} from "firebase-functions";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import { LoanStatus, Loan } from "../models/loan.model";
import { getRelationId } from "../utils/relation";
import { relationSchema, RelationValidated } from "../models/relation.model";


export async function getLoan(db: FirebaseFirestore.Firestore, relationId: string, loanId: string): Promise<Loan> {
  const loanSnap = await db.collection(`relations/${relationId}/loans/`).doc(loanId).get();

  if (!loanSnap.exists) {
    logger.error("🔥Loan ${relationId}/loans/${loanId} does not exist")
    throw new NotFoundError(`Loan ${relationId}/loans/${loanId} does not exist`);
  }
  return {...loanSnap.data(), id: loanId} as Loan;
}

export async function setLoanStatus(db: FirebaseFirestore.Firestore, relationId: string, loanId: string, status: LoanStatus ) {
    let loanUpdate: any = {
      status: status,
      inquiryDate: (status === "inquired") ? FieldValue.serverTimestamp() : undefined,
      loanDate: (status === "loaned") ? FieldValue.serverTimestamp() : undefined,
      returnDate: (status === "returned") ? FieldValue.serverTimestamp() : undefined,
    };

    await db.collection(`relations/${relationId}/loans/`).doc(loanId).set(loanUpdate, {merge: true});
}

export async function getRelationByUid(uid: string, otherUid: string): Promise<RelationValidated> {
  const db = getFirestore();
  const relationSnap = await db.collection("relations").doc(getRelationId(uid, otherUid)).get();

  if (!relationSnap.exists) {
    throw new NotFoundError(`No relation found between ${uid} and ${otherUid}`);
  }

  const relation = {...relationSnap.data(), id: relationSnap.id} as RelationValidated;
  const parseResult = relationSchema.safeParse(relation);
  if (!parseResult.success) {
    throw new Error(`Invalid relation data: ${JSON.stringify(parseResult.error)}`);
  }
  return parseResult.data;
}