/**
 * Ready-made consent templates a clinic can add in one click, then edit. Plain language,
 * not legal advice: the clinic stays responsible for the final wording.
 * `specialties` empty = useful for every clinic.
 */
export type ConsentPreset = { key: string; specialties: string[]; ar: { title: string; body: string }; en: { title: string; body: string } };

const common = {
  ar: "أقر أنا الموقع أدناه إن الدكتور شرح لي الإجراء والهدف منه، والبدائل المتاحة، والمخاطر والآثار الجانبية المحتملة، وإن عندي فرصة أسأل وكل أسئلتي اتجاوب عليها. وأقر إني قلت كل المعلومات الصحيحة عن صحتي والأدوية اللي باخدها والحساسية لو موجودة. وأعرف إن النتيجة بتختلف من شخص للتاني ومفيش ضمان لنتيجة معينة.",
  en: "I, the undersigned, confirm that the doctor explained the procedure and its purpose, the alternatives, and the possible risks and side effects, that I had the chance to ask questions and all of them were answered. I confirm that I gave true information about my health, my medicines and any allergies. I understand that results differ from person to person and that no specific result is guaranteed.",
};

export const CONSENT_PRESETS: ConsentPreset[] = [
  {
    key: "general",
    specialties: [],
    ar: { title: "إقرار وموافقة على العلاج", body: `${common.ar}\n\nوبناءً عليه، أوافق على إجراء العلاج المذكور بواسطة الفريق الطبي للعيادة.` },
    en: { title: "Consent to treatment", body: `${common.en}\n\nI therefore agree to the treatment described, carried out by the clinic's medical team.` },
  },
  {
    key: "photos",
    specialties: [],
    ar: { title: "موافقة على التصوير", body: "أوافق إن العيادة تصورني قبل وبعد العلاج عشان تتابع النتيجة وتحفظها في ملفي الطبي. الصور سرية ومش هتتنشر أو تتعرض على حد برا العيادة إلا بموافقة مكتوبة مني، ومن غير ما يبان وشي أو أي حاجة تعرّف بيا." },
    en: { title: "Consent to clinical photos", body: "I agree that the clinic may take photos before and after treatment to follow and record the result in my medical file. The photos are confidential and will not be published or shown to anyone outside the clinic without my written consent, and never in a way that identifies me." },
  },
  {
    key: "injectables",
    specialties: ["aesthetics", "dermatology"],
    ar: { title: "إقرار حقن البوتوكس والفيلر", body: `${common.ar}\n\nأعرف إن الآثار الجانبية الممكنة تشمل: احمرار أو تورم أو كدمات مكان الحقن، صداع، عدم تماثل مؤقت، وفي حالات نادرة انسداد وعائي محتاج علاج فوري. أقر إني مش حامل ولا بارضع، ومش واخد أدوية سيولة إلا اللي قلت عليها. هلتزم بتعليمات ما بعد الحقن.` },
    en: { title: "Botox and filler consent", body: `${common.en}\n\nI understand that possible side effects include redness, swelling or bruising at the injection site, headache, temporary asymmetry, and rarely a blocked blood vessel that needs urgent treatment. I confirm I am not pregnant or breastfeeding and take no blood thinners other than those I declared. I will follow the aftercare instructions.` },
  },
  {
    key: "laser",
    specialties: ["aesthetics", "dermatology"],
    ar: { title: "إقرار جلسات الليزر", body: `${common.ar}\n\nأعرف إن الليزر ممكن يعمل احمرار أو تورم مؤقت، تغير في لون الجلد، أو حروق نادرة، وإن عدد الجلسات بيختلف من شخص للتاني. أقر إني مش متعرض لشمس قوية أو تان في آخر أسبوعين، ومش باخد أدوية بتحسس من الضوء إلا اللي قلت عليها.` },
    en: { title: "Laser treatment consent", body: `${common.en}\n\nI understand that laser can cause temporary redness or swelling, skin colour changes, or rare burns, and that the number of sessions varies. I confirm I have had no strong sun exposure or tanning in the last two weeks and take no light-sensitising medicines other than those I declared.` },
  },
  {
    key: "dental",
    specialties: ["dental"],
    ar: { title: "إقرار علاج الأسنان والخلع", body: `${common.ar}\n\nأعرف إن علاج العصب أو الخلع أو الزرع ممكن يكون بعده ألم أو تورم أو نزيف بسيط، وفي حالات نادرة التهاب أو تنميل مؤقت. أقر إني قلت للدكتور لو عندي سكر أو ضغط أو باخد أدوية سيولة. هلتزم بالتعليمات بعد الجلسة.` },
    en: { title: "Dental treatment and extraction consent", body: `${common.en}\n\nI understand that root canal treatment, extraction or implants can be followed by pain, swelling or light bleeding, and rarely infection or temporary numbness. I confirm I told the dentist about diabetes, blood pressure or blood thinners. I will follow the aftercare instructions.` },
  },
  {
    key: "physio",
    specialties: ["physiotherapy"],
    ar: { title: "إقرار جلسات العلاج الطبيعي", body: `${common.ar}\n\nأعرف إن ممكن أحس بألم أو تعب في العضلات بعد الجلسات الأولى، وإني لازم أقول للأخصائي فوراً لو حسيت بألم شديد أو دوخة. هلتزم بالتمارين المنزلية اللي هتتوصف لي.` },
    en: { title: "Physiotherapy consent", body: `${common.en}\n\nI understand I may feel muscle soreness or tiredness after the first sessions, and I must tell the therapist straight away about severe pain or dizziness. I will do the home exercises prescribed to me.` },
  },
  {
    key: "minor_surgery",
    specialties: ["general", "dermatology", "obgyn", "ophthalmology"],
    ar: { title: "إقرار إجراء جراحي بسيط وتخدير موضعي", body: `${common.ar}\n\nأوافق على التخدير الموضعي. أعرف إن الإجراء ممكن يسيب أثر أو ندبة، وإن فيه احتمال نزيف أو التهاب، وإن العينة ممكن تتبعت للتحليل.` },
    en: { title: "Minor procedure and local anaesthetic consent", body: `${common.en}\n\nI agree to local anaesthetic. I understand that the procedure can leave a mark or scar, that bleeding or infection are possible, and that a sample may be sent for testing.` },
  },
  {
    /** Used by before/after photos: a case can go on the clinic website only once this is signed. */
    key: "photos_publish",
    specialties: ["aesthetics", "dental", "dermatology"],
    ar: {
      title: "موافقة على نشر صور قبل وبعد",
      body: "أوافق إن العيادة تنشر صور قبل وبعد العلاج الخاصة بيا على موقع العيادة وصفحاتها على السوشيال ميديا، عشان توري نتايج شغلها.\n\nبشرط: من غير اسمي أو أي بيانات بتعرّف بيا، ومن غير ما يبان وشي إلا لو العلاج نفسه في الوش ووافقت على كده. وأعرف إني أقدر أسحب موافقتي في أي وقت بإني أبلّغ العيادة، والصور هتتشال من موقع العيادة فوراً. الموافقة دي مش شرط عشان آخد العلاج.",
    },
    en: {
      title: "Consent to publish before and after photos",
      body: "I agree that the clinic may publish my before and after treatment photos on the clinic's website and social media pages to show the results of its work.\n\nOn condition that: my name and any detail that identifies me are never shown, and my face is not shown unless the treatment itself is on the face and I have agreed to that. I understand I can withdraw this consent at any time by telling the clinic, and the photos will be taken off the clinic's website straight away. This consent is not a condition of my treatment.",
    },
  },
  {
    key: "minor",
    specialties: ["pediatrics", "dental", "psychology"],
    ar: { title: "موافقة ولي الأمر على علاج طفل", body: `أقر أنا ولي الأمر الموقع أدناه إني الوصي القانوني على الطفل المذكور، وإن الدكتور شرح لي العلاج والبدائل والمخاطر، وأوافق على علاجه في العيادة.` },
    en: { title: "Parent or guardian consent for a child", body: "I, the undersigned parent or guardian, confirm that I am the legal guardian of the child named, that the doctor explained the treatment, alternatives and risks to me, and that I agree to the child's treatment at the clinic." },
  },
];

export function presetsFor(specialties: string[]): ConsentPreset[] {
  return CONSENT_PRESETS.filter((p) => p.specialties.length === 0 || p.specialties.some((s) => specialties.includes(s)));
}
