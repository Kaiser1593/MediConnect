// backend/utils/documentStorage.js
// Stockage disque des documents médicaux. Contrairement aux avatars
// (backend/uploads, servi en statique), ce dossier n'est exposé par
// aucune route : un fichier n'est lisible que via documentService, qui
// vérifie l'identité du demandeur.

const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const DOCUMENTS_DIR = path.join(__dirname, "..", "private", "documents");

// Le type est déduit des premiers octets, jamais de l'extension ni du
// Content-Type annoncés par le client, tous deux falsifiables.
const SIGNATURES = [
  { mimeType: "application/pdf", extension: ".pdf", bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { mimeType: "image/jpeg", extension: ".jpg", bytes: [0xff, 0xd8, 0xff] },
  {
    mimeType: "image/png",
    extension: ".png",
    bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
];

const detectFileType = (buffer) =>
  SIGNATURES.find(({ bytes }) => bytes.every((byte, index) => buffer[index] === byte)) || null;

const resolvePath = (storedName) => path.join(DOCUMENTS_DIR, path.basename(storedName));

const saveFile = async (buffer, extension) => {
  const storedName = `${crypto.randomBytes(24).toString("hex")}${extension}`;

  await fs.mkdir(DOCUMENTS_DIR, { recursive: true });
  await fs.writeFile(resolvePath(storedName), buffer, { flag: "wx" });

  return storedName;
};

const readFile = (storedName) => fs.readFile(resolvePath(storedName));

// "Best effort", comme deleteAvatarFile : un fichier déjà absent ne doit
// pas faire échouer l'appelant.
const deleteFile = async (storedName) => {
  try {
    await fs.unlink(resolvePath(storedName));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Échec de la suppression d'un document :", error.message);
    }
  }
};

module.exports = { DOCUMENTS_DIR, detectFileType, saveFile, readFile, deleteFile };
