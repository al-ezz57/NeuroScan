// إدارة حالة التطبيق
const NeuroScanApp = {
    currentSection: 'home',
    chatVisible: true,
    
    init: function() {
        this.bindEvents();
        this.loadRecentChats();
        this.checkDisclaimer();
        this.initializePage();
    },
    
    initializePage: function() {
        // إعادة تهيئة الصفحة عند التحميل
        this.showSection('home');
        
        // إضافة رسالة ترحيبية إذا كانت المحادثة فارغة
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages.children.length <= 1) {
            this.addMessage('مرحباً! أنا <strong>نورو المساعد</strong>. كيف يمكنني مساعدتك اليوم؟', 'bot');
        }
    },
    
    bindEvents: function() {
        // أحداث الأزرار
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
    });
        
// أحداث تحميل الصور
document.getElementById('uploadBtn').addEventListener('click', () => {
    document.getElementById('imageUpload').click();
});
        
document.getElementById('imageUpload').addEventListener('change', (e) => {
    this.uploadImage(e.target.files[0]);
});
        
// أحداث نافذة الإخلاء
document.getElementById('acceptDisclaimer').addEventListener('click', () => {
    this.acceptDisclaimer();
});
        
document.getElementById('rejectDisclaimer').addEventListener('click', () => {
    this.rejectDisclaimer();
});
        
document.querySelector('.close').addEventListener('click', () => {
    document.getElementById('disclaimerModal').style.display = 'none';
});
        
// أحداث التنقل
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
const section = link.getAttribute('data-section');
if (section) {
    this.showSection(section);
}
});
});
        
// زر إرسال الرسالة في قسم اتصل بنا
document.getElementById('sendMessageBtn').addEventListener('click', () => {
    this.sendContactMessage();
});
        
// أزرار العودة إلى المحادثة
document.getElementById('backToChatFromAbout').addEventListener('click', () => {
    this.showSection('home');
});
        
document.getElementById('backToChatFromContact').addEventListener('click', () => {
    this.showSection('home');
});
},
    
showSection: function(section) {
    // إخفاء جميع الأقسام
    document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.remove('active');
});
        
// إظهار القسم المطلوب
const targetSection = document.getElementById(section + '-section');
if (targetSection) {
    targetSection.classList.add('active');
            
    // إذا كان القسم هو المحادثة، تأكد من تهيئة العناصر
    if (section === 'home') {
        this.initializeChatElements();
    }
}
        
// تحديث حالة الروابط في القائمة
document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
if (link.getAttribute('data-section') === section) {
    link.classList.add('active');
}
});
        
// حفظ القسم الحالي
this.currentSection = section;
        
// إعادة ضبط التمرير إلى الأعلى
window.scrollTo(0, 0);
},
    
initializeChatElements: function() {
    // تهيئة عناصر المحادثة إذا لزم الأمر
    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        // التمرير إلى أحدث رسالة
        setTimeout(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 100);
}
},
    
checkDisclaimer: function() {
    // التحقق إذا كان المستخدم قد وافق على الإخلاء
    if (!localStorage.getItem('neuroscan-disclaimer-accepted')) {
        document.getElementById('disclaimerModal').style.display = 'flex';
    }
},
    
acceptDisclaimer: function() {
    localStorage.setItem('neuroscan-disclaimer-accepted', 'true');
    document.getElementById('disclaimerModal').style.display = 'none';
},
    
rejectDisclaimer: function() {
    alert('يجب الموافقة على إخلاء المسؤولية لاستخدام التطبيق');
},
    
sendMessage: function() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
        
    if (!message) return;
        
    // إضافة رسالة المستخدم
    this.addMessage(message, 'user');
    messageInput.value = '';
        
    // محاكاة رد المساعد
    this.simulateAIResponse(message);
},
    
addMessage: function(content, sender) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
        
    if (sender === 'bot') {
        messageDiv.innerHTML = `
            <div class="bot-icon">🤖</div>
            <div class="message-content">${content}</div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="message-content">${content}</div>
        `;
    }
        
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
        
    // حفظ المحادثة
    this.saveChat(content, sender);
},
    
simulateAIResponse: async function(message) {
    // عرض مؤشر الكتابة
    this.showTypingIndicator();
        
    try {
        // إرسال الرسالة لـ Gemini API
        const response = await fetch('http://localhost:8000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        this.hideTypingIndicator();
        this.addMessage(result.response, 'bot');
        
    } catch (error) {
        console.error('خطأ في المحادثة:', error);
        this.hideTypingIndicator();
        
        // رسالة خطأ واضحة
        this.addMessage(`
            <div class="analysis-result error">
                <h3><i class="fas fa-exclamation-circle"></i> خطأ في الاتصال</h3>
                <p>لا يمكن الاتصال بالذكاء الاصطناعي حالياً. سأجيب بناءً على المعلومات المحفوظة.</p>
                <p><strong>السبب المحتمل:</strong> مشكلة في الاتصال بالإنترنت أو الخادم</p>
            </div>
        `, 'bot');
        
        // استخدام الرد المحلي كـ fallback
        setTimeout(() => {
            let fallbackResponse = this.generateAIResponse(message);
            this.addMessage(fallbackResponse, 'bot');
        }, 1000);
    }
},
    
generateAIResponse: function(message) {
    const lowerMessage = message.toLowerCase();
        
    if (lowerMessage.includes('مرحبا') || lowerMessage.includes('اهلا') || lowerMessage.includes('السلام')) {
        return 'مرحباً بك! أنا <strong>نورو المساعد</strong>. كيف يمكنني مساعدتك اليوم؟';
    } else if (lowerMessage.includes('صداع') || lowerMessage.includes('رأس') || lowerMessage.includes('مؤلم')) {
        if (lowerMessage.includes('لا') || lowerMessage.includes('ليس') || lowerMessage.includes('ما عندي')) {
            return 'حسناً، لا مشكلة. هل هناك أعراض أخرى تشعر بها؟';
        }
        return 'أفهم أنك تعاني من الصداع. <br>• هل يمكنك وصف شدة الألم؟ (خفيف، متوسط، شديد)<br>• كم مرة يحدث هذا الصداع؟<br>• هل هناك أي شيء يخفف الألم أو يزيده؟';
    } else if (lowerMessage.includes('غثيان') || lowerMessage.includes('تقيؤ') || lowerMessage.includes('دوار')) {
        return 'شكراً للمعلومة. <br>• هل يصاحب الغثيان أي أعراض أخرى؟<br>• متى يحدث عادة؟<br>• هل يؤثر على قدرتك على الأكل أو الشرب؟';
    } else if (lowerMessage.includes('بصر') || lowerMessage.includes('رؤية') || lowerMessage.includes('عيون') || lowerMessage.includes('ضباب')) {
        return 'أفهم أن هناك تغيرات في الرؤية. <br>• هل هذه التغيرات مستمرة أم متقطعة؟<br>• هل تؤثر على كلتا العينين؟<br>• هل لاحظت أي أعراض أخرى مرتبطة بهذا؟';
    } else if (lowerMessage.includes('نوبات') || lowerMessage.includes('تشنج') || lowerMessage.includes('إغماء')) {
        return 'هذه معلومات مهمة. <br>• كم مرة حدثت هذه النوبات؟<br>• كم تستمر المدة عادة؟<br>• هل هناك محفزات معينة لها؟';
    } else if (lowerMessage.includes('ضعف') || lowerMessage.includes('تنmيل') || lowerMessage.includes('خدر')) {
        return 'شكراً للمعلومة. <br>• في أي جزء من الجسم تشعر بالضعف أو التنميل؟<br>• هل هو مستمر أم يأتي ويذهب؟<br>• هل يؤثر على حركتك أو نشاطاتك اليومية؟';
    } else if (lowerMessage.includes('كلام') || lowerMessage.includes('نطق') || lowerMessage.includes('تأتأة') || lowerMessage.includes('نسيان')) {
        return 'أفهم أن هناك تغيرات في الكلام أو الذاكرة. <br>• متى بدأت تلاحظ هذه التغيرات؟<br>• هل تزداد سوءاً مع الوقت؟<br>• هل لاحظها أحد آخر من المحيطين بك؟';
    } else if (lowerMessage.includes('صورة') || lowerMessage.includes('تحليل') || lowerMessage.includes('أشعة')) {
        return 'يمكنك تحميل صورة الأشعة عن طريق الزر الموجود أسفل الشات. سيقوم النموذج المتخصص بتصنيف الصورة، وسأقوم بتفسير النتائج وتقديم النصائح الطبية المناسبة.';
    } else if (lowerMessage.includes('نعم') || lowerMessage.includes('أجل') || lowerMessage.includes('yes') || lowerMessage.includes('يب')) {
        return 'شكراً للتأكيد. هل هناك تفاصيل أخرى تريد إضافتها؟';
    } else if (lowerMessage.includes('لا') || lowerMessage.includes('ليس') || lowerMessage.includes('لا أعاني') || lowerMessage.includes('مافي')) {
        return 'حسناً،. هل هناك أعراض أخرى تريد التحدث عنها؟';
    } else if (lowerMessage.includes('كاف') || lowerMessage.includes('كفاية') || lowerMessage.includes('انتهى') || lowerMessage.includes('خلص')) {
        return 'شكراً لك على هذه المعلومات القيمة. يمكنك الآن تحميل صور الأشعة لتحليلها أو الاستمرار في المحادثة.';
    } else {
        return 'شكراً لمشاركة هذه المعلومة. هل هناك أعراض أخرى تعاني منها؟ أو هل يمكنك إعطائي المزيد من التفاصيل عن ما ذكرته؟';
    }
},
    
showTypingIndicator: function() {
    const chatMessages = document.getElementById('chatMessages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
        
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
},
    
hideTypingIndicator: function() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
},

uploadImage: function(file) {
    if (!file) return;

    // التحقق من نوع الملف
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
        this.addMessage('❌ نوع الملف غير مدعوم. يرجى تحميل صورة بصيغة JPEG أو PNG أو GIF.', 'bot');
        return;
    }

    // التحقق من حجم الملف (5MB كحد أقصى)
    if (file.size > 5 * 1024 * 1024) {
        this.addMessage('❌ حجم الملف كبير جداً. الحد الأقصى هو 5MB.', 'bot');
        return;
    }

    // عرض رسالة التحميل
    this.addMessage('📸 جاري تحميل الصورة...', 'user');

    // قراءة الصورة وعرضها
    const reader = new FileReader();
    reader.onload = (e) => {
        // عرض الصورة المحملة
        this.addMessage(`
            <p>تم تحميل الصورة بنجاح</p>
            <img src="${e.target.result}" class="uploaded-image" alt="الصورة المحملة">
        `, 'user');

        // إضافة رسالة توضيحية
        this.addMessage('🔬 جاري تصنيف الصورة باستخدام النموذج المحلي المتخصص في أورام الدماغ...', 'bot');
        
        // إرسال الصورة للتحليل المدمج مع AI
        this.analyzeImageWithGemini(file);
    };
    reader.readAsDataURL(file);
},

// دالة التحليل المدمج مع Gemini AI
analyzeImageWithGemini: async function(file) {
    // عرض شريط التقدم للتحليل
    this.showProgressBar();
    
    try {
        // إنشاء FormData لإرسال الصورة
        const formData = new FormData();
        formData.append('file', file);
        
        // محاكاة شريط التقدم
        let width = 0;
        const progressInterval = setInterval(() => {
            if (width < 90) {
                width += 3;
                this.updateProgressBar(width);
            }
        }, 150);
        
        // إرسال الطلب للـ API المدمج
        const response = await fetch('http://localhost:8000/analyze-with-ai', {
            method: 'POST',
            body: formData
        });
        
        // إيقاف شريط التقدم
        clearInterval(progressInterval);
        this.updateProgressBar(100);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        // إخفاء شريط التقدم
        setTimeout(() => {
            this.hideProgressBar();
            this.displayGeminiAnalysisResult(result);
        }, 500);
        
    } catch (error) {
        console.error('Error analyzing image with Gemini:', error);
        this.hideProgressBar();
        
        // fallback للتحليل العادي
        this.addMessage(`
            <div class="analysis-result error">
                <h3><i class="fas fa-exclamation-circle"></i> خطأ في الاتصال بالذكاء الاصطناعي</h3>
                <p>سأقوم بالتحليل باستخدام النموذج المحلي...</p>
            </div>
        `, 'bot');
        
        // استخدام التحليل العادي كـ fallback
        this.analyzeImageWithAPI(file);
    }
},

// دالة إرسال الصورة للـ API
analyzeImageWithAPI: async function(file) {
    // عرض شريط التقدم للتحليل
    this.showProgressBar();

    try {
        // إنشاء FormData لإرسال الصورة
        const formData = new FormData();
        formData.append('file', file);

        // محاكاة شريط التقدم
        let width = 0;
        const progressInterval = setInterval(() => {
            if (width < 90) {
                width += 5;
                this.updateProgressBar(width);
            }
        }, 100);

        // إرسال الطلب للـ API
        const response = await fetch('http://localhost:8000/predict', {
            method: 'POST',
            body: formData
        });

        // إيقاف شريط التقدم
        clearInterval(progressInterval);
        this.updateProgressBar(100);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        // إخفاء شريط التقدم
        setTimeout(() => {
            this.hideProgressBar();
            this.displayAnalysisResult(result);
        }, 500);

    } catch (error) {
        console.error('Error analyzing image:', error);
        this.hideProgressBar();
        this.addMessage(`
            <div class="analysis-result error">
                <h3><i class="fas fa-exclamation-circle"></i> خطأ في التحليل</h3>
                <p>حدث خطأ أثناء تحليل الصورة. يرجى التأكد من تشغيل الخادم والمحاولة مرة أخرى.</p>
                <p><strong>تفاصيل الخطأ:</strong> ${error.message}</p>
            </div>
        `, 'bot');
    }
},

// دالة عرض نتائج التحليل
displayAnalysisResult: function(result) {
    const className = result.class;
    const confidence = (result.confidence * 100).toFixed(1);

    // ترجمة أسماء الأورام للعربية
    const tumorTranslations = {
        'glioma_tumor': 'ورم في الخلايا الدبقية (Glioma)',
        'meningioma_tumor': 'ورم في الأغشية السحائية (Meningioma)',
        'pituitary_tumor': 'ورم في الغدة النخامية (Pituitary)',
        'no_tumor': 'لا يوجد ورم'
    };

    const arabicClassName = tumorTranslations[className] || className;

    if (className === 'no_tumor') {
        this.addMessage(`
            <div class="analysis-result">
                <h3><i class="fas fa-check-circle"></i> نتيجة سلبية</h3>
                <p>الصورة لا تظهر أي علامات لوجود ورم في الدماغ.</p>
                <p><strong>التصنيف:</strong> ${arabicClassName}</p>
                <p><strong>نسبة الثقة:</strong> ${confidence}%</p>
                <p><em>هذه النتيجة للمساعدة فقط ولا تغني عن استشارة الطبيب.</em></p>
            </div>
        `, 'bot');
    } else {
        this.addMessage(`
            <div class="analysis-result warning">
                <h3><i class="fas fa-exclamation-triangle"></i> نتيجة إيجابية</h3>
                <p>الصورة تظهر علامات لوجود ورم من نوع: <strong>${arabicClassName}</strong></p>
                <p><strong>نسبة الثقة:</strong> ${confidence}%</p>
                <p><em>يرجى مراجعة طبيب متخصص للتشخيص الدقيق والعلاج.</em></p>
            </div>
        `, 'bot');

        // إظهار تنبيه إذا كانت نسبة الثقة عالية
        if (confidence > 70) {
            this.showNotification('نتيجة عالية الخطورة', 'يوصى بالتوجه إلى الطبيب في أقرب وقت ممكن للفحص الدقيق.', 'warning');
        }
    }
},

// دالة عرض نتائج التحليل مع Gemini
displayGeminiAnalysisResult: function(result) {
    const className = result.class;
    const arabicClassName = result.arabic_class;
    const confidence = (result.confidence * 100).toFixed(1);
    const aiAnalysis = result.ai_analysis;
    
    if (className === 'no_tumor') {
        this.addMessage(`
            <div class="analysis-result">
                <h3><i class="fas fa-check-circle"></i> نتيجة التصنيف: سلبية</h3>
                <p><strong>🔬 تصنيف النموذج المحلي:</strong> ${arabicClassName}</p>
                <hr>
                <h4><i class="fas fa-user-md"></i> تفسير طبي من الذكاء الاصطناعي:</h4>
                <div class="ai-analysis">${aiAnalysis}</div>
            </div>
        `, 'bot');
    } else {
        this.addMessage(`
            <div class="analysis-result warning">
                <h3><i class="fas fa-exclamation-triangle"></i> نتيجة التصنيف: إيجابية</h3>
                <p><strong>🔬 تصنيف النموذج المحلي:</strong> ${arabicClassName}</p>
                <hr>
                <h4><i class="fas fa-user-md"></i> تفسير طبي من الذكاء الاصطناعي:</h4>
                <div class="ai-analysis">${aiAnalysis}</div>
            </div>
        `, 'bot');
        
        // إظهار تنبيه إذا كانت نسبة الثقة عالية
        if (confidence > 70) {
            this.showNotification('نتيجة عالية الخطورة', 'يوصى بالتوجه إلى الطبيب في أقرب وقت ممكن للفحص الدقيق.', 'warning');
        }
    }
},

// الدالة القديمة للمحاكاة (يمكن الاحتفاظ بها كـ fallback)
analyzeImage: function() {
    // عرض شريط التقدم للتحليل
    this.showProgressBar();

    // محاكاة عملية التحليل
    let width = 0;
    const interval = setInterval(() => {
        if (width >= 100) {
            clearInterval(interval);

            // إضافة نتيجة التحليل بعد اكتمالها
            setTimeout(() => {
                this.hideProgressBar();

                const isNormal = Math.random() > 0.3;
                const confidence = (Math.random() * 0.2 + 0.8).toFixed(3) * 100;

                if (isNormal) {
                    this.addMessage(`
                        <div class="analysis-result">
                            <h3><i class="fas fa-check-circle"></i> نتيجة سلبية</h3>
                            <p>الصورة لا تظهر أي علامات لوجود ورم في الدماغ.</p>
                            <p><strong>نسبة الثقة:</strong> ${confidence}%</p>
                        </div>
                    `, 'bot');
                } else {
                    const tumorTypes = ['Glioma', 'Meningioma', 'Pituitary'];
                    const randomType = tumorTypes[Math.floor(Math.random() * tumorTypes.length)];

                    this.addMessage(`
                        <div class="analysis-result warning">
                            <h3><i class="fas fa-exclamation-triangle"></i> نتيجة إيجابية</h3>
                            <p>الصورة تظهر علامات لوجود ورم من نوع: <strong>${randomType}</strong></p>
                            <p><strong>نسبة الثقة:</strong> ${confidence}%</p>
                            <p><em>يرجى مراجعة طبيب متخصص للتشخيص الدقيق والعلاج.</em></p>
                        </div>
                    `, 'bot');

                    if (confidence > 70) {
                        this.showNotification('نتيجة عالية الخطورة', 'يوصى بالتوجه إلى الطبيب في أقرب وقت ممكن للفحص الدقيق.', 'warning');
                    }
                }
            }, 500);
        } else {
            width += 2;
            this.updateProgressBar(width);
        }
    }, 50);
},

showProgressBar: function() {
    document.getElementById('progressBar').style.display = 'block';
},

hideProgressBar: function() {
    document.getElementById('progressBar').style.display = 'none';
    this.updateProgressBar(0);
},
    
updateProgressBar: function(progress) {
    document.getElementById('progress').style.width = progress + '%';
},
    
saveChat: function(content, sender) {
    // حفظ المحادثة في localStorage
    let chats = JSON.parse(localStorage.getItem('neuroscan-chats') || '[]');
    chats.push({
        content: content,
        sender: sender,
        timestamp: new Date().toISOString()
    });

    localStorage.setItem('neuroscan-chats', JSON.stringify(chats));

    // تحديث قائمة المحادثات الحديثة
    this.loadRecentChats();
},
    
loadRecentChats: function() {
    const recentChats = document.getElementById('recent-chats');
    const chats = JSON.parse(localStorage.getItem('neuroscan-chats') || '[]');
        
    if (chats.length === 0) {
        recentChats.innerHTML = '<p>سيظهر هنا سجل المحادثات الخاصة بك</p>';
        return;
    }
        
    // عرض آخر 5 محادثات
    const recent = chats.slice(-5);
    let html = '';
        
    recent.forEach(chat => {
        const date = new Date(chat.timestamp).toLocaleDateString('ar-SA');
        const preview = chat.content.replace(/<[^>]*>/g, ''); // إزالة HTML tags
        const shortPreview = preview.length > 30 ? 
            preview.substring(0, 30) + '...' : preview;
            
        html += `
            <div class="recent-chat">
                <p><strong>${date}</strong>: ${shortPreview}</p>
            </div>
        `;
    });
        
    recentChats.innerHTML = html;
},
    
sendContactMessage: function() {
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const message = document.getElementById('message').value;
        
    if (!name || !email || !message) {
        this.showNotification('خطأ', 'يرجى ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
        
    // محاكاة إرسال الرسالة
    this.showNotification('شكراً لك', 'تم إرسال رسالتك بنجاح، سنتواصل معك قريباً.', 'success');
        
    // مسح الحقول
    document.getElementById('name').value = '';
    document.getElementById('email').value = '';
    document.getElementById('message').value = '';
},
    
showNotification: function(title, message, type = 'info') {
    // إنشاء عنصر الإشعار
    const notification = document.createElement('div');
    notification.className = `notification ${type === 'warning' ? 'notification-warning' : ''}`;
    notification.innerHTML = `
        <h4>${title}</h4>
            <p>${message}</p>
            `;
        
    // إضافة الإشعار إلى body
    document.body.appendChild(notification);
        
    // إظهار الإشعار بتحريكه
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
        
    // إخفاء الإشعار بعد 5 ثوان
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 5000);
}
};

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    NeuroScanApp.init();
});

// إغلاق نافذة الإخلاء بالنقر خارجها
window.addEventListener('click', function(event) {
    const modal = document.getElementById('disclaimerModal');
    if (event.target === modal) {
        modal.style.display = 'none';
        }
        });