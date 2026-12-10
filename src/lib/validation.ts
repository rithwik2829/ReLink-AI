import { z } from "zod";

export const itemTypeSchema = z.enum(["lost", "found"]);

export const itemCategorySchema = z.enum([
  "electronics",
  "keys",
  "wallet_bag",
  "clothing",
  "accessories",
  "books_notes",
  "id_card",
  "other",
]);

export const itemAttributesSchema = z.object({
  color: z.string().trim().max(80).optional().default(""),
  brand: z.string().trim().max(80).optional().default(""),
  material: z.string().trim().max(80).optional().default(""),
  distinguishingMarks: z.string().trim().max(240).optional().default(""),
  visibleText: z.string().trim().max(160).optional().default(""),
});

export const createItemSchema = z
  .object({
    type: itemTypeSchema,
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
    category: itemCategorySchema,
    description: z.string().trim().min(10, "Please describe the item (at least 10 characters)").max(1500),
    attributes: itemAttributesSchema.optional().default({
      color: "",
      brand: "",
      material: "",
      distinguishingMarks: "",
      visibleText: "",
    }),
    photoDataUrl: z
      .string()
      .max(1_800_000, "Compressed photo must be under 1.8 MB")
      .optional()
      .nullable(),
    zoneId: z.string().trim().min(1, "Please pick a campus zone"),
    pinX: z.number().min(0).max(100),
    pinY: z.number().min(0).max(100),
    occurredAt: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Invalid date/time",
    }),
    secretDetail: z.string().trim().max(600).optional(),
    containsIdRedaction: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.type === "found" && (!data.secretDetail || data.secretDetail.trim().length < 6)) {
      ctx.addIssue({
        code: "custom",
        path: ["secretDetail"],
        message: "Found reports require a finder-only verification detail (at least 6 characters) that only the owner would know.",
      });
    }
  });

export const analyzeImageSchema = z.object({
  imageBase64: z.string().min(20, "Image payload is required").max(2_000_000),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
});

export const submitVerificationSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.string().trim().min(1, "Please answer all verification questions").max(500),
      })
    )
    .min(1),
});

export const createHandoffSchema = z.object({
  deskZoneId: z.string().min(1),
  proposedWindow: z.string().trim().min(4).max(120),
});

export const staffActionSchema = z.object({
  action: z.enum([
    "confirm_handoff",
    "close_case",
    "force_match_verify",
    "reject_match",
    "reset_verification_cooldown",
  ]),
  note: z.string().trim().max(400).optional(),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().max(80).optional().default(""),
    email: z.string().trim().email("Please enter a valid campus or personal email").max(160),
    campusAffiliation: z
      .enum(["Student", "Faculty / Researcher", "Campus Staff", "Visitor"])
      .optional()
      .default("Student"),
    department: z.string().trim().max(100).optional().default(""),
    campusIdLast4: z
      .string()
      .trim()
      .regex(/^$|^\d{4}$/, "Enter exactly 4 digits for optional desk check-in, or leave blank")
      .optional()
      .default(""),
    preferredZoneId: z.string().trim().optional().default("zone-student-union"),
    notifyMatchAlerts: z.boolean().default(true),
    notifyHandoffUpdates: z.boolean().default(true),
    authMethod: z.enum(["password", "magic_link", "sign_in"]).default("password"),
    password: z.string().max(128).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.authMethod !== "sign_in" && data.fullName.trim().length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["fullName"],
        message: "Full name must be at least 2 characters",
      });
    }
    if (data.authMethod !== "sign_in" && !data.preferredZoneId.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["preferredZoneId"],
        message: "Select a preferred pickup campus zone",
      });
    }
    if (
      (data.authMethod === "password" || data.authMethod === "sign_in") &&
      data.password.trim().length < 8
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 8 characters (or switch to Magic Link).",
      });
    }
  });
