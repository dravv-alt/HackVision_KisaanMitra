# Crop Doctor — Model & Dataset Upgrade TODO

Current live model: `plant_disease_recog_model_pwp.keras` (`EfficientNetB4`, `160×160×3`, `Dense(39, sigmoid)`, Keras `3.5.0`, saved `2024-12-10`, likely PlantVillage 39-class — no training notebook or `class_indices` stored in repo).

---

## 1. Known Issues in Current `vision_engine.py`
- [ ] **Fix class list mismatch:** `DEFAULT_CLASS_NAMES` lists only `25` classes while the `.keras` model outputs `39` classes (`25–38` return `"Unknown"`, and `0–24` may be misaligned).
- [ ] **Fix double normalization:** `vision_engine.py` divides pixels by `255.0` (`[0, 1]`), while standard Keras `EfficientNetB4` expects `[0, 255]` floats (built-in rescaling layer).
- [ ] **Auto-load `class_names.json`:** Load exact label order from a JSON file beside the `.keras` model instead of hardcoding class lists.
- [ ] **Remove duplicate `detect_disease` definition:** `VisionEngine` defines `detect_disease` twice (lines 115 and 269).
- [ ] **Confidence gate & retake prompt:** Return a *"Please retake a clearer leaf photo"* response when top prediction confidence is below threshold (or hits `Not_a_Leaf / Background`).

---

## 2. Target Real-World Indian Crop Leaf Photo Datasets (Pure Crops / Leaves)
### Multi-Crop Foundations
- [ ] **FC45DHLPD** (Mendeley Data, MNIT Jaipur) — 15 crops / 45 classes (Rice, Wheat, Maize, Sugarcane, Cotton, Soybean, Groundnut, Chilli, Potato, Tomato, Citrus, Grapes, Papaya, Cashew, Cassava).
- [ ] **20k+ Multi-Class Crop Disease Images** (Kaggle: `jawadali1045/20k-multi-class-crop-disease-images`) — Wheat, Rice, Cotton, Maize, Sugarcane.
- [ ] **Top Agriculture Crop Disease India** (Kaggle: `kamaljitsingh/top-agriculture-crop-disease-india`) — Rice, Wheat, Corn, Sugarcane (~13.3k images).
- [ ] **PlantDoc** (GitHub: `pratikkayal/PlantDoc-Dataset` / Kaggle: `spMohanty/plant-doc`) — real-world field images across 13 species (good independent holdout test set).
- [ ] **CCMT** (Mendeley Data / Kaggle) — Cashew, Cassava, Maize, Tomato (~24.8k raw field photos).
- [ ] **PlantSeg** (Kaggle / arXiv) — 34 plant types / 115 diseases (~11.4k diseased + ~8k healthy wild leaf photos).

### Crop-Specific Leaf Datasets
- [ ] **Rice / Paddy:** `paddy-disease-classification` (Paddy Doctor, 16k+ Tamil Nadu field photos) + Shertha, Gujarat rice leaf dataset.
- [ ] **Wheat:** `yosefmoges/wheat-leaf-dataset` / Kaggle `Crops Disease Dataset` (Rust, Blight, Smut).
- [ ] **Cotton:** Mendeley `Cotton Leaf Disease Dataset with Severity Levels` + `seroshkarim/cotton-leaf-disease-dataset`.
- [ ] **Sugarcane:** `pritpalsingh/sugarcane-leaf-disease-dataset` (Maharashtra field photos: Red Rot, Mosaic, Rust, Yellow Leaf, Healthy).
- [ ] **Groundnut:** Mendeley `Dataset of groundnut plant leaf images for classification and detection` (~10k+ Karnataka field photos).
- [ ] **Soybean:** Kaggle `Soybean Leaf Dataset for Disease Classification`.
- [ ] **Mustard:** `Healthy-Disease Mustard Leaf Set (HDMLS)` (Alternaria Blight, White Rust).
- [ ] **Pigeonpea (Tur):** Mendeley `A novel pigeonpea leaf dataset for detection and classification of pigeonpea leaf diseases`.
- [ ] **Millets:** Kaggle `Millet Crop Health Classification (Healthy, Rust, Blast)`.
- [ ] **Onion & Chilli:** Mendeley `COLD` (DOI: `10.17632/7nxxn4gj5s.3`) + Pune `Image Dataset of Red and White Onion Bulbs and Leaves`.
- [ ] **Coffee & Tea:** Kaggle `vbookshelf/coffee-leaf-diseases` + Tea sickness / tea leaf disease dataset.

---

## 3. Anti-Leakage Deduplication & Split Pipeline (Critical Before Training)
- [ ] **Use RAW/original folders only:** Skip pre-augmented folders (`augmented`, `aug`, `enhanced`, `processed`). Apply augmentations only on-the-fly during training *after* splitting.
- [ ] **Normalize class names** into unified `Crop___Disease` format and merge synonymous labels (e.g., `Rice___normal` vs `Rice___Healthy`).
- [ ] **Deduplicate across all datasets** using **MD5 + Perceptual Hash (`imagehash.phash` for both normal & horizontally flipped copies)** with Union-Find clustering.
- [ ] **Audit label conflicts:** Inspect flagged clusters where two source datasets assign different disease labels to the same photo.
- [ ] **Group-aware split (`GroupShuffleSplit`):** Force every duplicate/near-duplicate cluster into a single split (`train` / `val` / `test`) and assert `0` overlapping clusters.
- [ ] **Independent field holdout test set:** Evaluate final model on an unseen real-world dataset (e.g., `PlantDoc` or newly captured phone photos) — never trust merged-split validation accuracy alone.

---

## 4. Training & Deployment in Kaggle
- [ ] Load Kaggle datasets directly via `kagglehub.dataset_download(...)` (Internet ON, GPU T4/P100); upload Mendeley zips once as a private Kaggle dataset.
- [ ] Train `EfficientNetB4` (or `MobileNetV3`/`ConvNeXt-Tiny`) at `224×224`+ with field augmentations (flip, rotation, zoom, brightness, contrast) and **internal rescaling** (`[0, 255]` input).
- [ ] Optionally filter/mask softmax logits by the **crop selected in KisaanMitra's Crop Doctor UI** to avoid cross-crop confusion (e.g., Groundnut Leaf Spot vs Cotton Leaf Spot).
- [ ] Export and place both `crop_doctor_indian_v1.keras` and `class_names.json` into `Backend/Farm_management/Farming_stage/models/`.
- [ ] Update `VisionEngine` to load the new model + `class_names.json` and verify against real field leaf photos.
