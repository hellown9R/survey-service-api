import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT || 8080;
export const DATABASE_URL = process.env.DATABASE_URL;
export const ACCOUNT_ID = process.env.ACCOUNT_ID;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set');
}
if (!ACCOUNT_ID) {
  throw new Error('ACCOUNT_ID is not set');
}
