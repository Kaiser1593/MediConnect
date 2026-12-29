-- =====================================================
--  Migration v2 : médecins favoris, documents médicaux, rappels
--  À appliquer UNE FOIS sur une base mediconnect existante, sans
--  recharger le schéma (aucune donnée existante n'est modifiée).
-- =====================================================

USE mediconnect;

CREATE TABLE favoris (
  patient_id    INT UNSIGNED NOT NULL,
  medecin_id    INT UNSIGNED NOT NULL,
  date_creation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (patient_id, medecin_id),
  CONSTRAINT fk_favoris_patient FOREIGN KEY (patient_id)
    REFERENCES patients(id) ON DELETE CASCADE,
  CONSTRAINT fk_favoris_medecin FOREIGN KEY (medecin_id)
    REFERENCES medecins(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE documents (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rendez_vous_id INT UNSIGNED NOT NULL,
  categorie      ENUM('ORDONNANCE', 'COMPTE_RENDU', 'CERTIFICAT', 'AUTRE')
                 NOT NULL DEFAULT 'AUTRE',
  nom_original   VARCHAR(255) NOT NULL,   -- affiché au patient
  nom_fichier    VARCHAR(80)  NOT NULL,   -- nom aléatoire sur le disque
  type_mime      VARCHAR(50)  NOT NULL,
  taille_octets  INT UNSIGNED NOT NULL,
  date_creation  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT uq_documents_fichier UNIQUE (nom_fichier),
  CONSTRAINT fk_documents_rendez_vous FOREIGN KEY (rendez_vous_id)
    REFERENCES rendez_vous(id) ON DELETE CASCADE,

  INDEX idx_documents_rendez_vous (rendez_vous_id)
) ENGINE = InnoDB;

ALTER TABLE rendez_vous
  ADD COLUMN rappel_envoye_le DATETIME NULL AFTER notes_medecin;
