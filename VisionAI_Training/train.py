import os
import json
import numpy as np
import tensorflow as tf

from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ReduceLROnPlateau,
    ModelCheckpoint
)

from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import classification_report, confusion_matrix


# ============================================================
# 1. CONFIGURATION
# ============================================================

DATASET_DIR = r"C:\ReactProjects\VisionAI_Dataset"
OUTPUT_DIR = r"C:\ReactProjects\VisionAI_Training\output"

TRAIN_DIR = os.path.join(DATASET_DIR, "Train")
VAL_DIR = os.path.join(DATASET_DIR, "Validation")
TEST_DIR = os.path.join(DATASET_DIR, "Test")

IMG_SIZE = (224, 224)
BATCH_SIZE = 8
SEED = 42

INITIAL_EPOCHS = 10
FINE_TUNE_EPOCHS = 10

os.makedirs(OUTPUT_DIR, exist_ok=True)


print("=" * 60)
print("VISIONAI CUSTOM MODEL TRAINING")
print("=" * 60)

print("\nTensorFlow version:", tf.__version__)
print("Dataset:", DATASET_DIR)
print("Output:", OUTPUT_DIR)


# ============================================================
# 2. CHECK DATASET PATHS
# ============================================================

for folder in [TRAIN_DIR, VAL_DIR, TEST_DIR]:
    if not os.path.exists(folder):
        raise FileNotFoundError(
            f"Dataset folder not found: {folder}"
        )

print("\nDataset folders found successfully.")


# ============================================================
# 3. LOAD DATASETS
# ============================================================

print("\nLoading training dataset...")

train_ds = tf.keras.utils.image_dataset_from_directory(
    TRAIN_DIR,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=True,
    seed=SEED
)

print("\nLoading validation dataset...")

val_ds = tf.keras.utils.image_dataset_from_directory(
    VAL_DIR,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False
)

print("\nLoading test dataset...")

test_ds = tf.keras.utils.image_dataset_from_directory(
    TEST_DIR,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False
)


# ============================================================
# 4. GET CLASS NAMES
# ============================================================

class_names = train_ds.class_names
num_classes = len(class_names)

print("\n" + "=" * 60)
print("CLASSES")
print("=" * 60)
if num_classes != 13:
    raise ValueError(
        f"Expected 13 classes, but found {num_classes}. "
        "Check the dataset folders before training."
    )


for i, name in enumerate(class_names):
    print(f"{i}: {name}")

print("\nNumber of classes:", num_classes)

if num_classes != 13:
    raise ValueError(
        f"Expected 14 classes, but found {num_classes}. "
        "Check the dataset folders before training."
    )


# ============================================================
# SAVE CLASS MAPPING
# ============================================================

class_names_path = os.path.join(
    OUTPUT_DIR,
    "class_names.json"
)

with open(
    class_names_path,
    "w",
    encoding="utf-8"
) as f:
    json.dump(
        class_names,
        f,
        indent=4
    )

print("\nClass mapping saved to:")
print(class_names_path)


# ============================================================
# 5. PERFORMANCE SETTINGS
# ============================================================

AUTOTUNE = tf.data.AUTOTUNE

train_ds = train_ds.prefetch(AUTOTUNE)
val_ds = val_ds.prefetch(AUTOTUNE)
test_ds = test_ds.prefetch(AUTOTUNE)


# ============================================================
# 6. CALCULATE CLASS WEIGHTS
# ============================================================

print("\nCalculating class weights...")

train_labels = []

for _, labels in train_ds.unbatch():
    train_labels.append(int(labels.numpy()))

train_labels = np.array(train_labels)

weights = compute_class_weight(
    class_weight="balanced",
    classes=np.arange(num_classes),
    y=train_labels
)

class_weights = {
    i: float(weights[i])
    for i in range(num_classes)
}

print("\nClass weights:")

for i, name in enumerate(class_names):
    print(
        f"{name}: {class_weights[i]:.4f}"
    )


# ============================================================
# 7. DATA AUGMENTATION
# ============================================================

data_augmentation = tf.keras.Sequential(
    [
        layers.RandomFlip("horizontal"),
        layers.RandomRotation(0.08),
        layers.RandomZoom(0.10),
        layers.RandomContrast(0.10),
    ],
    name="data_augmentation"
)


# ============================================================
# 8. LOAD MOBILENETV2
# ============================================================

print("\nLoading MobileNetV2...")

base_model = MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)

# Initially freeze MobileNetV2
base_model.trainable = False

print("MobileNetV2 loaded.")
print("Pretrained layers frozen.")


# ============================================================
# 9. BUILD CUSTOM CLASSIFICATION MODEL
# ============================================================

inputs = layers.Input(
    shape=(224, 224, 3)
)

x = data_augmentation(inputs)

x = preprocess_input(x)

x = base_model(
    x,
    training=False
)

x = layers.GlobalAveragePooling2D()(x)

x = layers.Dropout(0.30)(x)

outputs = layers.Dense(
    num_classes,
    activation="softmax",
    name="custom_predictions"
)(x)

model = models.Model(
    inputs,
    outputs,
    name="VisionAI_Custom_MobileNetV2"
)


# ============================================================
# 10. INITIAL TRAINING
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()


# ============================================================
# CHECKPOINT PATHS
# ============================================================

phase1_weights_path = os.path.join(
    OUTPUT_DIR,
    "best_model_phase1.weights.h5"
)

phase2_weights_path = os.path.join(
    OUTPUT_DIR,
    "best_model_phase2.weights.h5"
)


# ============================================================
# PHASE 1 CALLBACKS
# ============================================================

phase1_callbacks = [
    ModelCheckpoint(
        phase1_weights_path,
        monitor="val_accuracy",
        save_best_only=True,
        save_weights_only=True,
        mode="max",
        verbose=1
    ),

    EarlyStopping(
        monitor="val_accuracy",
        patience=4,
        restore_best_weights=True,
        mode="max",
        verbose=1
    ),

    ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.3,
        patience=2,
        min_lr=1e-7,
        verbose=1
    )
]


print("\n" + "=" * 60)
print("PHASE 1 TRAINING")
print("=" * 60)


history_initial = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=INITIAL_EPOCHS,
    class_weight=class_weights,
    callbacks=phase1_callbacks
)


# ============================================================
# RECORD BEST PHASE 1 ACCURACY
# ============================================================

phase1_best_accuracy = max(
    history_initial.history["val_accuracy"]
)

print(
    "\nBest Phase 1 validation accuracy:",
    phase1_best_accuracy
)


# ============================================================
# 11. FINE-TUNING
# ============================================================

print("\n" + "=" * 60)
print("PHASE 2 — FINE-TUNING")
print("=" * 60)

base_model.trainable = True


# Freeze the earlier MobileNetV2 layers.
# Fine-tune only the later layers.

fine_tune_from = 130

for layer in base_model.layers[:fine_tune_from]:
    layer.trainable = False


# Keep BatchNormalization layers frozen for stability.

for layer in base_model.layers:

    if isinstance(
        layer,
        layers.BatchNormalization
    ):
        layer.trainable = False


trainable_count = sum(
    1
    for layer in base_model.layers
    if layer.trainable
)

print(
    "Trainable MobileNetV2 layers:",
    trainable_count
)


# ============================================================
# RECOMPILE FOR FINE-TUNING
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.00001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)


# ============================================================
# PHASE 2 CALLBACKS
# ============================================================

phase2_callbacks = [
    ModelCheckpoint(
        phase2_weights_path,
        monitor="val_accuracy",
        save_best_only=True,
        save_weights_only=True,
        mode="max",
        verbose=1
    ),

    EarlyStopping(
        monitor="val_accuracy",
        patience=4,
        restore_best_weights=True,
        mode="max",
        verbose=1
    ),

    ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.3,
        patience=2,
        min_lr=1e-7,
        verbose=1
    )
]


history_fine = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=FINE_TUNE_EPOCHS,
    class_weight=class_weights,
    callbacks=phase2_callbacks
)


# ============================================================
# RECORD BEST PHASE 2 ACCURACY
# ============================================================

phase2_best_accuracy = max(
    history_fine.history["val_accuracy"]
)

print(
    "\nBest Phase 2 validation accuracy:",
    phase2_best_accuracy
)


# ============================================================
# 12. LOAD THE GLOBAL BEST WEIGHTS
# ============================================================

print("\n" + "=" * 60)
print("SELECTING BEST MODEL")
print("=" * 60)

if phase2_best_accuracy >= phase1_best_accuracy:

    print(
        "Phase 2 produced the best validation accuracy."
    )

    if not os.path.exists(
        phase2_weights_path
    ):
        raise FileNotFoundError(
            "Phase 2 best weights were not found."
        )

    model.load_weights(
        phase2_weights_path
    )

    best_validation_accuracy = phase2_best_accuracy

    print(
        "Best Phase 2 weights loaded successfully."
    )

else:

    print(
        "Phase 1 produced the best validation accuracy."
    )

    if not os.path.exists(
        phase1_weights_path
    ):
        raise FileNotFoundError(
            "Phase 1 best weights were not found."
        )

    model.load_weights(
        phase1_weights_path
    )

    best_validation_accuracy = phase1_best_accuracy

    print(
        "Best Phase 1 weights loaded successfully."
    )

print(
    "\nGlobal best validation accuracy:",
    best_validation_accuracy
)


# ============================================================
# 13. TEST SET EVALUATION
# ============================================================

print("\n" + "=" * 60)
print("FINAL TEST EVALUATION")
print("=" * 60)

test_loss, test_accuracy = model.evaluate(
    test_ds,
    verbose=1
)

print("\nTest Loss:", test_loss)
print("Test Accuracy:", test_accuracy)


# ============================================================
# 14. GENERATE PREDICTIONS
# ============================================================

print("\nGenerating test predictions...")

y_true = []
y_pred = []

for images, labels in test_ds:

    predictions = model.predict(
        images,
        verbose=0
    )

    predicted_classes = np.argmax(
        predictions,
        axis=1
    )

    y_true.extend(
        labels.numpy()
    )

    y_pred.extend(
        predicted_classes
    )

y_true = np.array(y_true)
y_pred = np.array(y_pred)


# ============================================================
# 15. CLASSIFICATION REPORT
# ============================================================

print("\n" + "=" * 60)
print("CLASSIFICATION REPORT")
print("=" * 60)

report = classification_report(
    y_true,
    y_pred,
    target_names=class_names,
    digits=4,
    zero_division=0
)

print(report)


report_path = os.path.join(
    OUTPUT_DIR,
    "classification_report.txt"
)

with open(
    report_path,
    "w",
    encoding="utf-8"
) as f:

    f.write(
        "VISIONAI CUSTOM MODEL CLASSIFICATION REPORT\n"
    )

    f.write(
        "=" * 60 + "\n\n"
    )

    f.write(
        f"Best Validation Accuracy: "
        f"{best_validation_accuracy}\n"
    )

    f.write(
        f"Test Loss: {test_loss}\n"
    )

    f.write(
        f"Test Accuracy: {test_accuracy}\n\n"
    )

    f.write(report)


print(
    "Classification report saved:"
)

print(report_path)


# ============================================================
# 16. CONFUSION MATRIX
# ============================================================

print("\nGenerating confusion matrix...")

cm = confusion_matrix(
    y_true,
    y_pred
)

print("\nConfusion Matrix:")
print(cm)


try:

    import matplotlib.pyplot as plt

    plt.figure(
        figsize=(12, 10)
    )

    plt.imshow(cm)

    plt.title(
        "VisionAI Custom Model - Confusion Matrix"
    )

    plt.xlabel(
        "Predicted Class"
    )

    plt.ylabel(
        "True Class"
    )

    plt.xticks(
        range(num_classes),
        class_names,
        rotation=45,
        ha="right"
    )

    plt.yticks(
        range(num_classes),
        class_names
    )

    for i in range(num_classes):

        for j in range(num_classes):

            plt.text(
                j,
                i,
                cm[i, j],
                ha="center",
                va="center"
            )

    plt.tight_layout()

    confusion_path = os.path.join(
        OUTPUT_DIR,
        "confusion_matrix.png"
    )

    plt.savefig(
        confusion_path,
        dpi=150,
        bbox_inches="tight"
    )

    plt.close()

    print(
        "Confusion matrix saved:"
    )

    print(confusion_path)

except Exception as e:

    print(
        "Could not save confusion matrix image:"
    )

    print(e)


# ============================================================
# 17. SAVE FINAL MODEL
# ============================================================

final_model_path = os.path.join(
    OUTPUT_DIR,
    "visionai_custom_model.keras"
)

print("\nSaving final model...")

model.save(
    final_model_path
)

print("\nFinal model saved:")
print(final_model_path)


# ============================================================
# 18. SAVE TRAINING INFORMATION
# ============================================================

training_info = {

    "tensorflow_version": tf.__version__,

    "model": "MobileNetV2",

    "input_size": "224x224",

    "num_classes": num_classes,

    "class_names": class_names,

    "batch_size": BATCH_SIZE,

    "initial_epochs": INITIAL_EPOCHS,

    "fine_tune_epochs": FINE_TUNE_EPOCHS,

    "best_phase1_validation_accuracy":
        float(phase1_best_accuracy),

    "best_phase2_validation_accuracy":
        float(phase2_best_accuracy),

    "best_validation_accuracy":
        float(best_validation_accuracy),

    "test_loss":
        float(test_loss),

    "test_accuracy":
        float(test_accuracy)
}


training_info_path = os.path.join(
    OUTPUT_DIR,
    "training_info.json"
)

with open(
    training_info_path,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        training_info,
        f,
        indent=4
    )


print("\nTraining information saved:")
print(training_info_path)


# ============================================================
# 19. COMPLETE
# ============================================================

print("\n" + "=" * 60)
print("TRAINING COMPLETE")
print("=" * 60)

print("\nOutput files:")

for filename in sorted(
    os.listdir(OUTPUT_DIR)
):

    print(" -", filename)


print("\nIMPORTANT:")
print("Do NOT convert to TensorFlow.js yet.")
print("First inspect the test accuracy, classification report,")
print("and confusion matrix.")