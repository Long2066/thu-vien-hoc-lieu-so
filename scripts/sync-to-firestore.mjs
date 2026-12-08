import fs from "fs/promises";
import path from "path";
import { initializeApp } from "firebase/app";
import { doc, getFirestore, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyB1OVSYNjJqo3KSKxCxj2cYKx5k8f0C07I",
  authDomain: "thu-vien-hoc-lieu-so.firebaseapp.com",
  projectId: "thu-vien-hoc-lieu-so",
  storageBucket: "thu-vien-hoc-lieu-so.firebasestorage.app",
  messagingSenderId: "866344463512",
  appId: "1:866344463512:web:cc76a4e6ad0b1bf542f4ed",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const dbPath = path.join(process.cwd(), "data", "library-db.json");
const raw = await fs.readFile(dbPath, "utf-8");
const parsed = JSON.parse(raw);

await setDoc(doc(db, "library_state", "main"), {
  ...parsed,
  _syncedAt: new Date().toISOString(),
});

console.log(
  `Đã đồng bộ ${parsed.resources.length} học liệu, ${parsed.subjects.length} môn KNTT và ${parsed.users.length} người dùng lên Firebase Firestore (thu-vien-hoc-lieu-so)!`
);
process.exit(0);
