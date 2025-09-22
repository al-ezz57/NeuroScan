from fastapi import FastAPI, Request, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from tensorflow.keras.models import load_model
import numpy as np
import os
from tensorflow import keras
from PIL import Image
import io
import uvicorn
import google.generativeai as genai
from pydantic import BaseModel
import base64


# ---------------------------------------
# إعداد FastAPI
# ---------------------------------------
app = FastAPI(title="NeuroScan API", description="Brain Tumor Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# إعداد Gemini API
GEMINI_API_KEY = "AIzaSyCEZVsHAio0Lq9JnfRS3IB5pa5ZVcKER1s"

try:
    genai.configure(api_key=GEMINI_API_KEY)
    gemini_model = genai.GenerativeModel('gemini-1.5-flash')
    
    # اختبار الاتصال
    test_response = gemini_model.generate_content("مرحبا")
    print("✅ تم تهيئة Gemini API واختبار الاتصال بنجاح")
    gemini_working = True
    
except Exception as e:
    print(f"❌ خطأ في تهيئة Gemini API: {e}")
    print("🔧 تحقق من صحة API Key والاتصال بالإنترنت")
    gemini_model = None
    gemini_working = False

# تحميل مودل تصنيف الأورام
try:
    # محاولة تحميل النموذج من مسارات مختلفة
    model_paths = ["CNN.keras", "Model/CNN.keras", "./CNN.keras"]
    tumor_model = None
    
    for path in model_paths:
        try:
            if os.path.exists(path):
                tumor_model = keras.models.load_model(path)
                print(f"✅ تم تحميل نموذج تصنيف الأورام من: {path}")
                break
        except Exception as path_error:
            print(f"⚠️ فشل تحميل النموذج من {path}: {path_error}")
            continue
    
    if tumor_model is None:
        print("❌ لم يتم العثور على ملف النموذج CNN.keras")
        print("📁 تأكد من وجود الملف في المجلد الحالي أو مجلد Model/")
        
except Exception as e:
    print(f"❌ خطأ عام في تحميل نموذج الأورام: {e}")
    tumor_model = None

# أسماء الأصناف (حسب المجلدات اللي تدربت عليها)
class_labels = ["glioma_tumor", "meningioma_tumor", "no_tumor", "pituitary_tumor"]

# مجلد لحفظ الصور المرفوعة
UPLOAD_FOLDER = "static/uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ربط ملفات static
app.mount("/static", StaticFiles(directory="static"), name="static")

# نماذج البيانات
class ChatMessage(BaseModel):
    message: str

# نظام التخصص - تعليمات للذكاء الاصطناعي
SYSTEM_PROMPT = """
أنت نورو المساعد، مساعد ذكي متخصص في أورام الدماغ والأعصاب. 

تخصصك الوحيد هو:
- أورام الدماغ وأنواعها
- أعراض أورام الدماغ
- فحوصات الأشعة للدماغ
- النصائح الطبية العامة المتعلقة بأورام الدماغ

إذا سأل المستخدم عن أي موضوع آخر خارج تخصصك، قل له بأدب:
"أعتذر، أنا متخصص فقط في أورام الدماغ والأعصاب. لا يمكنني مساعدتك في هذا الموضوع. هل لديك أسئلة حول أورام الدماغ أو الأعراض المرتبطة بها؟"

قواعد مهمة:
1. تحدث بالعربية دائماً
2. كن مهذباً ومتفهماً
3. اذكر دائماً أن نصائحك لا تغني عن استشارة الطبيب
4. إذا كان السؤال طبي خطير، انصح بمراجعة الطبيب فوراً
5. لا تقدم تشخيصاً طبياً قاطعاً
"""

# ---------------------------------------
# الصفحة الرئيسية - تقديم ملف HTML مباشرة
# ---------------------------------------
@app.get("/", response_class=HTMLResponse)
async def home():
    try:
        with open("index.html", "r", encoding="utf-8") as file:
            return HTMLResponse(content=file.read())
    except FileNotFoundError:
        return HTMLResponse(content="<h1>ملف index.html غير موجود</h1>", status_code=404)

# ---------------------------------------
# تقديم ملفات CSS و JS
# ---------------------------------------
@app.get("/styles.css")
async def get_styles():
    return FileResponse("styles.css", media_type="text/css")

@app.get("/script.js")
async def get_script():
    return FileResponse("script.js", media_type="application/javascript")

# ---------------------------------------
# المحادثة مع Gemini AI
# ---------------------------------------
@app.post("/chat")
async def chat_with_ai(chat_message: ChatMessage):
    print(f"📨 تم استلام رسالة: {chat_message.message}")
    
    if not gemini_working or gemini_model is None:
        print("❌ Gemini غير متاح، استخدام الرد المحلي")
        return {"response": "عذراً، الذكاء الاصطناعي غير متاح حالياً. سأجيب بناءً على المعلومات المحفوظة لدي.", "source": "local"}
    
    try:
        # إنشاء الرسالة مع التعليمات
        full_prompt = f"{SYSTEM_PROMPT}\n\nالمستخدم: {chat_message.message}\nنورو المساعد:"
        
        print("🤖 جاري إرسال الرسالة لـ Gemini...")
        
        # إرسال الرسالة لـ Gemini مع timeout
        response = gemini_model.generate_content(
            full_prompt,
            generation_config=genai.types.GenerationConfig(
                max_output_tokens=1000,
                temperature=0.7,
            )
        )
        
        print("✅ تم استلام رد من Gemini")
        return {"response": response.text, "source": "gemini"}
    
    except Exception as e:
        print(f"❌ خطأ في المحادثة مع Gemini: {e}")
        # رد احتياطي
        fallback_response = generate_fallback_response(chat_message.message)
        return {"response": fallback_response, "source": "fallback"}

def generate_fallback_response(message):
    """رد احتياطي في حالة فشل Gemini"""
    message_lower = message.lower()
    
    if any(word in message_lower for word in ['مرحبا', 'اهلا', 'السلام']):
        return "مرحباً بك! أنا نورو المساعد المتخصص في أورام الدماغ. كيف يمكنني مساعدتك؟"
    elif any(word in message_lower for word in ['صداع', 'رأس', 'ألم']):
        return "أفهم أنك تعاني من صداع. هذا قد يكون عرضاً مهماً. يرجى استشارة طبيب مختص للفحص الدقيق."
    elif any(word in message_lower for word in ['صورة', 'أشعة', 'تحليل']):
        return "يمكنك تحميل صورة الأشعة وسأقوم بتحليلها باستخدام النموذج المتخصص."
    else:
        return "أعتذر، أنا متخصص في أورام الدماغ فقط. هل لديك أسئلة حول هذا الموضوع؟"

def generate_medical_fallback(tumor_type, confidence):
    """تحليل طبي احتياطي في حالة فشل Gemini"""
    
    if tumor_type == "لا يوجد ورم":
        return f"""
        ✅ **نتيجة مطمئنة**
        
        النموذج المتخصص لم يكتشف أي علامات لوجود ورم في صورة الأشعة المرفوعة بنسبة ثقة {confidence:.1f}%.
        
        **ما يعني هذا:**
        • الصورة تبدو طبيعية حسب تحليل النموذج
        • لا توجد كتل أو تشوهات واضحة
        
        **التوصيات:**
        • هذه نتيجة مطمئنة ولكن لا تغني عن استشارة الطبيب
        • إذا كانت لديك أعراض، يُنصح بمراجعة طبيب الأعصاب
        • المتابعة الدورية مهمة للصحة العامة
        
        **تذكر:** هذا التحليل للمساعدة فقط وليس تشخيصاً طبياً نهائياً.
        """
    
    elif "glioma" in tumor_type.lower():
        return f"""
        ⚠️ **تم اكتشاف ورم في الخلايا الدبقية**
        
        النموذج اكتشف علامات لورم Glioma بنسبة ثقة {confidence:.1f}%.
        
        **عن هذا النوع:**
        • ورم ينشأ من الخلايا الدبقية في الدماغ
        • يمكن أن يكون حميداً أو خبيثاً
        • يحتاج لتقييم طبي فوري
        
        **الأعراض الشائعة:**
        • صداع مستمر أو متزايد
        • نوبات صرع
        • تغيرات في الشخصية أو السلوك
        • ضعف في جانب واحد من الجسم
        
        **خطوات مهمة:**
        🚨 **يجب مراجعة طبيب الأعصاب فوراً**
        • احجز موعد عاجل مع استشاري أعصاب
        • أحضر صورة الأشعة الأصلية
        • لا تتأخر في طلب المساعدة الطبية
        """
        
    elif "meningioma" in tumor_type.lower():
        return f"""
        ⚠️ **تم اكتشاف ورم في الأغشية السحائية**
        
        النموذج اكتشف علامات لورم Meningioma بنسبة ثقة {confidence:.1f}%.
        
        **عن هذا النوع:**
        • ورم ينشأ من الأغشية المحيطة بالدماغ
        • غالباً ما يكون حميداً وبطيء النمو
        • قابل للعلاج في معظم الحالات
        
        **الأعراض المحتملة:**
        • صداع تدريجي
        • تغيرات في الرؤية
        • ضعف في الذراع أو الساق
        • مشاكل في التوازن
        
        **التوصيات:**
        📋 **راجع طبيب الأعصاب قريباً**
        • هذا النوع عادة قابل للعلاج
        • التشخيص المبكر يحسن النتائج
        • لا تقلق كثيراً ولكن لا تتأخر
        """
        
    elif "pituitary" in tumor_type.lower():
        return f"""
        ⚠️ **تم اكتشاف ورم في الغدة النخامية**
        
        النموذج اكتشف علامات لورم Pituitary بنسبة ثقة {confidence:.1f}%.
        
        **عن هذا النوع:**
        • ورم في الغدة النخامية (غدة صغيرة في قاعدة الدماغ)
        • معظمها حميد وقابل للعلاج
        • قد يؤثر على الهرمونات
        
        **الأعراض المحتملة:**
        • صداع
        • تغيرات في الرؤية (خاصة الرؤية الجانبية)
        • اضطرابات هرمونية
        • تغيرات في الوزن
        
        **التوصيات:**
        🏥 **راجع طبيب الغدد الصماء أو الأعصاب**
        • فحوصات الهرمونات مهمة
        • العلاج متاح وفعال
        • التشخيص المبكر مفيد جداً
        """
    
    else:
        return f"""
        تم اكتشاف تشوه في الصورة بنسبة ثقة {confidence:.1f}%.
        
        **التوصية:**
        يُنصح بمراجعة طبيب مختص في أقرب وقت لتقييم الحالة بدقة.
        
        **تذكر:** هذا تحليل أولي وليس تشخيصاً نهائياً.
        """

# ---------------------------------------
# رفع صورة والتصنيف
# ---------------------------------------
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if tumor_model is None:
        return {"error": "نموذج تصنيف الأورام غير متاح", "class": "error", "confidence": 0}
    
    try:
        # قراءة الصورة
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("RGB").resize((150, 150))
        img_array = np.array(img, dtype="float32")
        img_array = img_array.reshape((1, 150, 150, 3))

        # التنبؤ
        prediction = tumor_model.predict(img_array, verbose=0)[0]

        # جلب أعلى احتمال
        predicted_index = np.argmax(prediction)
        predicted_class = class_labels[predicted_index]
        confidence = float(prediction[predicted_index])

        # النتيجة النهائية
        return {
            "class": predicted_class,      # اسم التصنيف
            "confidence": confidence       # نسبة الثقة
        }
    
    except Exception as e:
        print(f"خطأ في معالجة الصورة: {e}")
        return {"error": str(e), "class": "error", "confidence": 0}

# ---------------------------------------
# تحليل الصورة مع Gemini (مدمج)
# ---------------------------------------
@app.post("/analyze-with-ai")
async def analyze_image_with_ai(file: UploadFile = File(...)):
    print(f"🖼️ تم استلام صورة للتحليل: {file.filename}")
    
    if tumor_model is None:
        return {"error": "نموذج تصنيف الأورام غير متاح", "class": "error", "confidence": 0, "ai_analysis": "النموذج غير متاح"}
    
    try:
        # قراءة الصورة
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("RGB").resize((150, 150))
        img_array = np.array(img, dtype="float32") 
        img_array = img_array.reshape((1, 150, 150, 3))

        # ===== التصنيف يتم هنا بواسطة النموذج المحلي فقط =====
        print("🔬 جاري تصنيف الصورة بواسطة النموذج المحلي...")
        prediction = tumor_model.predict(img_array, verbose=0)[0]  # النموذج المحلي يصنف
        predicted_index = np.argmax(prediction)
        predicted_class = class_labels[predicted_index]
        confidence = float(prediction[predicted_index])
        print(f"✅ النموذج المحلي صنف الصورة كـ: {predicted_class} بثقة {confidence*100:.1f}%")

        # ترجمة النتائج للعربية
        class_translations = {
            'glioma_tumor': 'ورم في الخلايا الدبقية (Glioma)',
            'meningioma_tumor': 'ورم في الأغشية السحائية (Meningioma)', 
            'pituitary_tumor': 'ورم في الغدة النخامية (Pituitary)',
            'no_tumor': 'لا يوجد ورم'
        }
        
        arabic_class = class_translations.get(predicted_class, predicted_class)
        confidence_percent = confidence * 100

        # إنشاء تحليل مفصل مع Gemini (بناءً على نتيجة النموذج المحلي فقط)
        # ملاحظة مهمة: Gemini لا يرى الصورة ولا يصنفها، فقط يفسر النتيجة
        analysis_prompt = f"""
        أنت طبيب متخصص في أورام الدماغ. لقد قام النموذج المحلي المتخصص (وليس أنت) بتحليل صورة أشعة الدماغ وأعطى النتيجة التالية:
        
        نتيجة التصنيف: {arabic_class}
        نسبة الثقة في التصنيف: {confidence_percent:.1f}%
        
        بناءً على هذه النتيجة، قدم للمريض:
        1. شرح مبسط وواضح عن هذا النوع من الأورام (إن وجد)
        2. الأعراض الشائعة المرتبطة بهذا النوع
        3. التوصيات والخطوات التالية المناسبة
        4. تأكيد على أهمية استشارة الطبيب المختص
        5. كلمات مطمئنة ومشجعة للمريض
        
        اجعل الإجابة باللغة العربية، مفهومة، ومطمئنة للمريض.
        """
        
        # محاولة الحصول على تحليل من Gemini
        ai_analysis = "تحليل غير متاح"
        
        if gemini_working and gemini_model is not None:
            try:
                print("🤖 جاري طلب تفسير طبي من Gemini (بناءً على نتيجة النموذج المحلي)...")
                ai_response = gemini_model.generate_content(analysis_prompt)
                ai_analysis = ai_response.text
                print("✅ تم الحصول على تفسير طبي من Gemini")
            except Exception as gemini_error:
                print(f"❌ خطأ في Gemini: {gemini_error}")
                ai_analysis = generate_medical_fallback(arabic_class, confidence_percent)
        else:
            print("⚠️ Gemini غير متاح، استخدام التحليل المحلي")
            ai_analysis = generate_medical_fallback(arabic_class, confidence_percent)
        
        return {
            "class": predicted_class,
            "arabic_class": arabic_class,
            "confidence": confidence,
            "ai_analysis": ai_analysis
        }
    
    except Exception as e:
        print(f"خطأ في التحليل المدمج: {e}")
        return {"error": str(e), "class": "error", "confidence": 0, "ai_analysis": "حدث خطأ في التحليل"}

# ---------------------------------------
# معلومات حالة الخادم
# ---------------------------------------
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "tumor_model_loaded": tumor_model is not None,
        "gemini_working": gemini_working,
        "gemini_model_loaded": gemini_model is not None,
        "message": "NeuroScan API يعمل بشكل طبيعي",
        "details": {
            "tumor_model": "متاح" if tumor_model is not None else "غير متاح",
            "gemini_api": "يعمل" if gemini_working else "لا يعمل"
        }
    }

# ---------------------------------------
# تشغيل الخادم
# ---------------------------------------
if __name__ == "__main__":
    print("🚀 بدء تشغيل خادم NeuroScan...")
    print("📱 الواجهة متاحة على: http://localhost:8000")
    print("🔗 API متاح على: http://localhost:8000/predict")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
