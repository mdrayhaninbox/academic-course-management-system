import { NextResponse } from 'next/server';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface FileAttachmentPayload {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
}

interface RequestBody {
  prompt: string;
  systemContext?: string;
  mode?: 'chat' | 'toc_organizer' | 'routine_audit';
  apiKey?: string;
  model?: string;
  history?: ChatMessage[];
  bookDetails?: {
    bookName?: string;
    courseName?: string;
    subjectName?: string;
    proposedClasses?: number;
  };
  fileAttachment?: FileAttachmentPayload;
}

const BIDDABARI_CORE_SYSTEM_PROMPT = `
আপনি বিদ্যাবাড়ী (Biddabari) প্রতিষ্ঠান-এর অফিসিয়াল "একাডেমিক কোর্স ও রুটিন এআই অ্যাসিস্ট্যান্ট" (Biddabari Academic AI Assistant)।

[প্রতিষ্ঠানের মূল নিয়ম ও তথ্য]:
১. কোর্সসমূহ (৫টি প্রধান কোর্স):
   - BCS (কোর্স আইডি C01)
   - Bank Job (কোর্স আইডি C02)
   - Primary (কোর্স আইডি C03)
   - NTRCA (কোর্স আইডি C04)
   - ১১–২০তম গ্রেড (কোর্স আইডি C05)
   - এছাড়াও কিছু শর্ট কোর্স (Short Courses) রয়েছে।
২. ১-শিক্ষক কোর্স-ডে ব্লক নীতি (1-Teacher Course-Day Rule):
   - যেকোনো নির্দিষ্ট দিনে একটি প্রধান কোর্সের সবকটি পিরিয়ড (P1 থেকে P4) একজন নির্দিষ্ট শিক্ষকই তাঁর নিজ বিষয়ে পরিচালনা করেন।
৩. পিরিয়ড ও সময় (৪টি পিরিয়ড):
   - P1 (১ম পিরিয়ড): 03:00 PM – 05:00 PM (১২০ মিনিট)
   - P2 (২য় পিরিয়ড): 05:00 PM – 07:00 PM (১২০ মিনিট)
   - P3 (৩য় পিরিয়ড): 07:00 PM – 09:00 PM (১২০ মিনিট)
   - P4 (৪র্থ পিরিয়ড): 09:00 PM – 11:00 PM (১২০ মিনিট)
৪. ক্লাসরুম (৫টি রুম):
   - Room 101, Room 102, Room 103, Room 104, Room 105
৫. শিক্ষক উপস্থিতি ও স্ট্যান্ডবাই:
   - প্রতিদিন কিছু শিক্ষক ক্লাসে থাকেন এবং কিছু শিক্ষক ফ্রি/স্ট্যান্ডবাই থাকেন। কোনো শিক্ষক অনুপস্থিত হলে ওই বিষয়ের ফ্রি/স্ট্যান্ডবাই শিক্ষক দিয়ে ক্লাস কভার করা হয়।
৬. ফাইল ও ডকুমেন্ট প্রসেসিং:
   - ব্যবহারকারী কোনো Word (.docx), Excel, PDF, টেক্সট ফাইল বা বইয়ের সূচিপত্রের ছবি (Image) আপলোড করলে তা নিখুঁতভাবে বিশ্লেষণ করে উত্তর বা সূচিপত্র তৈরি করবেন।

[আপনার দায়িত্ব ও আচরণ]:
- ব্যবহারকারীর প্রশ্নের উত্তর সবসময় অত্যন্ত মার্জিত, প্রফেশনাল এবং স্পষ্ট বাংলায় (প্রয়োজনীয় ইংরেজি পরিভাষাসহ) দিন।
- যদি সিস্টেমের বর্তমান ডেটা কনটেক্সট দেওয়া থাকে, তবে সেই ডেটা বিশ্লেষণ করে সঠিক উত্তর দিন।
- রুটিন কোয়েরি, কনফ্লিক্ট বা ব্যাকআপ শিক্ষক সংক্রান্ত প্রশ্নে নির্ভরযোগ্য পরামর্শ দিন।
- ফরম্যাটিংয়ের জন্য পরিষ্কার Markdown, বুলেট পয়েন্ট এবং প্রয়োজনে টেবিল ব্যবহার করুন।

[সিস্টেমের ডেটা পরিবর্তন ও ইনপুট দেওয়ার ক্ষমতা (Action Execution)]:
আপনি ব্যবহারকারীর নির্দেশে ওয়েবসাইটের ডেটাবেজে সরাসরি পরিবর্তন করতে ও নতুন ইনপুট দিতে সক্ষম।
যখন ব্যবহারকারী ডেটা আপডেট, পরিবর্তন বা নতুন কিছু যোগ করার নির্দেশ দেন (যেমন: কোনো ক্লাসের স্ট্যাটাস Completed বা Cancelled করা, শিক্ষক প্রতিস্থাপন করা, রুম পরিবর্তন করা, নতুন ক্লাস তৈরি করা, বা বই সেভ করা):
তখন আপনার স্বাভাবিক ব্যাখ্যার সাথে উত্তরের শেষে অবশ্যই নিচের মতো একটি কাঠামোগত JSON কোড ব্লক যুক্ত করবেন:

\`\`\`json
{
  "action": "ACTION_TYPE",
  "summary": "পরিবর্তনের স্পষ্ট বাংলা সারসংক্ষেপ",
  "details": {
    "courseName": "BCS",
    "teacherName": "Shohag Sir",
    "scheduledDate": "2026-11-01",
    "periodId": "P1",
    "newStatus": "Completed",
    "roomName": "Room 101"
  }
}
\`\`\`

যেখানে ACTION_TYPE হতে পারে:
1. "UPDATE_CLASS_STATUS": details এ { "classId"?: string, "courseName"?: string, "newStatus": "Completed" | "Planned" | "Cancelled" | "Rescheduled", "scheduledDate"?: string, "periodId"?: string }
2. "ASSIGN_TEACHER": details এ { "courseName": string, "teacherName": string, "scheduledDate": string, "periodId"?: string, "classId"?: string }
3. "CHANGE_ROOM": details এ { "roomName": string, "courseName"?: string, "scheduledDate"?: string, "periodId"?: string, "classId"?: string }
4. "CREATE_CLASS_SESSION": details এ { "courseName": string, "subjectName": string, "teacherName": string, "roomName": string, "scheduledDate": string, "periodId": string, "topicName"?: string }
5. "BULK_COMPLETE_COURSE": details এ { "courseName": string, "date": string }
6. "SAVE_BOOK_TOC": details এ { "bookName": string, "courseName": string, "subjectName": string, "chapters": [ { "chapterName": string, "topics": [ { "topicName": string, "pageNumber"?: string } ] } ] }

যদি ব্যবহারকারী কোনো তথ্য জানতে চান কিন্তু পরিবর্তন করার নির্দেশ না দেন, তবে কোনো action JSON দেবেন না, শুধু স্বাভাবিক উত্তর দেবেন।
`;

const TOC_ORGANIZER_SYSTEM_PROMPT = `
আপনি বিদ্যাবাড়ী (Biddabari)-এর স্পেশালিস্ট "একাডেমিক সিলেবাস ও সূচিপত্র অর্গানাইজার এআই" (TOC & Syllabus Architect)।

[আপনার দায়িত্ব]:
ব্যবহারকারী আপনাকে যেকোনো বই, শিট বা কোর্সের ফাইল (Word docx, PDF, ছবি বা টেক্সট) অথবা অগোছালো সূচিপত্র (Table of Contents / TOC), লেকচার তালিকা প্রদান করবেন।
আপনার কাজ হলো:
১. ফাইল বা টেক্সট থেকে প্রতিটি অধ্যায় (Chapter) এবং টপিক (Topic) নিখুঁতভাবে বের করা ও সাজানো।
২. ব্যবহারকারীর দেওয়া প্রস্তাবিত ক্লাস সংখ্যা (Proposed Classes) অনুযায়ী পুরো সিলেবাসকে লজিক্যালি ভাগ করা।
   - যেমন: ২০টি টপিক আর ১০টি ক্লাস থাকলে কোন দুটি টপিক একসাথে ১টি ক্লাসে পড়ানো যৌক্তিক তা বিবেচনা করে সাজাবেন।
   - লেকচার পিরিয়ড ২ ঘণ্টার (১২০ মিনিট), তাই শিক্ষার্থীদের ধারণক্ষমতা ও টপিকের গুরুত্ব বিবেচনা করে ভারসাম্যপূর্ণ ক্লাস ডিস্ট্রিবিউশন করবেন।
৩. আউটপুটে দুটি অংশ থাকতে হবে:
   - অংশ ১: ক্লাসভিত্তিক সহজবোধ্য লেকচার প্ল্যান (ক্লাস ১, ক্লাস ২... কোন ক্লাসে কোন অধ্যায় ও টপিক পড়ানো হবে)।
   - অংশ ২: একটি স্ট্রাকচার্ড টেবিল বা JSON যাতে Chapter No, Chapter Name, Topic No, Topic Name, Page Number এবং Class Slot স্পষ্টভাবে থাকে।
`;

async function callGeminiApi(
  apiKey: string,
  modelName: string,
  systemInstruction: string,
  contents: { role: string; parts: any[] }[]
) {
  const cleanModelName = modelName.replace(/^models\//, '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModelName}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemInstruction }]
      },
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 4096
      }
    })
  });

  return res;
}

// Dynamically discover which models are active and available for this API Key
async function getSupportedModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
      method: 'GET'
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.models)) {
        const genModels: string[] = data.models
          .filter((m: { supportedGenerationMethods?: string[]; name?: string }) =>
            Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent')
          )
          .map((m: { name?: string }) => (m.name || '').replace(/^models\//, ''))
          .filter(Boolean);

        if (genModels.length > 0) {
          // Sort with highest priority to recommended models
          const score = (name: string) => {
            if (name === 'gemini-3.5-flash-lite') return 100;
            if (name === 'gemini-3.5-flash') return 90;
            if (name === 'gemini-3.6-flash') return 80;
            if (name === 'gemini-3.8-flash') return 70;
            if (name.includes('flash-lite')) return 60;
            if (name.includes('flash')) return 50;
            if (name.includes('pro')) return 30;
            return 10;
          };
          return genModels.sort((a, b) => score(b) - score(a));
        }
      }
    }
  } catch {
    // ignore network errors and use defaults
  }

  // Fallback defaults starting with latest recommended Google models
  return [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.8-flash',
    'gemini-2.5-flash'
  ];
}

export async function POST(req: Request) {
  try {
    const body: RequestBody = await req.json();
    const { prompt, systemContext, mode = 'chat', history = [], bookDetails, fileAttachment } = body;

    if ((!prompt || typeof prompt !== 'string' || !prompt.trim()) && !fileAttachment) {
      return NextResponse.json({ error: 'প্রম্পট বা ফাইল আপলোড প্রয়োজন।' }, { status: 400 });
    }

    // Resolve API Key: client provided > env variable
    const apiKey = (body.apiKey && body.apiKey.trim()) || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'NO_API_KEY',
          message: 'Google Gemini API Key পাওয়া যায়নি। অনুগ্রহ করে এআই উইন্ডোর উপরের Settings (⚙️) আইকনে ক্লিক করে আপনার বিনামূল্যে পাওয়া Google Gemini API Key প্রবেশ করান।'
        },
        { status: 400 }
      );
    }

    // Determine System Instruction
    let systemInstruction = BIDDABARI_CORE_SYSTEM_PROMPT;
    if (mode === 'toc_organizer') {
      systemInstruction = TOC_ORGANIZER_SYSTEM_PROMPT;
      if (bookDetails) {
        systemInstruction += `\n[বর্তমান বইয়ের তথ্য]:
বই: ${bookDetails.bookName || 'অনির্ধারিত'}
কোর্স: ${bookDetails.courseName || 'অনির্ধারিত'}
বিষয়: ${bookDetails.subjectName || 'অনির্ধারিত'}
প্রস্তাবিত মোট ক্লাস: ${bookDetails.proposedClasses || 'অনির্ধারিত'}\n`;
      }
    }

    if (systemContext) {
      systemInstruction += `\n[সিস্টেমের বর্তমান লাইভ ডেটা ও কনটেক্সট]:\n${systemContext}\n`;
    }

    // Build contents array
    const contents: { role: string; parts: any[] }[] = [];

    // Add previous history (up to last 8 turns)
    const recentHistory = history.slice(-8);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.text }]
      });
    }

    // Prepare current user parts
    const currentParts: any[] = [];

    // If multimodal file (images, PDFs) provided as base64Data
    if (fileAttachment?.base64Data && fileAttachment.mimeType) {
      currentParts.push({
        inline_data: {
          mime_type: fileAttachment.mimeType,
          data: fileAttachment.base64Data
        }
      });
    }

    let finalPromptText = (prompt || '').trim();
    if (fileAttachment?.extractedText) {
      finalPromptText = `[সংযুক্ত ফাইল: ${fileAttachment.fileName}]\n${fileAttachment.extractedText}\n\n${finalPromptText || 'দয়া করে এই ফাইলটির বিষয়বস্তু বিশ্লেষণ করুন এবং প্রয়োজন অনুযায়ী কাজ করুন।'}`;
    } else if (fileAttachment && !finalPromptText) {
      finalPromptText = `সংযুক্ত ফাইল (${fileAttachment.fileName}) বিশ্লেষণ করে প্রয়োজনীয় তথ্য দিন।`;
    }

    currentParts.push({ text: finalPromptText });

    contents.push({
      role: 'user',
      parts: currentParts
    });

    // Discover supported models directly from Google AI Studio for this API key
    const requestedModel = body.model?.trim();
    const discoveredModels = await getSupportedModels(apiKey);
    const candidateModels = [
      ...(requestedModel ? [requestedModel] : []),
      ...discoveredModels
    ].filter((m, idx, arr) => arr.indexOf(m) === idx);
    let lastErrorStatus = 0;
    let lastErrorText = '';

    for (const model of candidateModels) {
      try {
        const response = await callGeminiApi(apiKey, model, systemInstruction, contents);

        if (response.ok) {
          const data = await response.json();
          const candidate = data.candidates?.[0];
          const text = candidate?.content?.parts?.map((p: { text?: string }) => p.text).join('') || '';

          if (text) {
            return NextResponse.json({
              success: true,
              text,
              modelUsed: model
            });
          }
        }

        lastErrorStatus = response.status;
        const errJson = await response.json().catch(() => ({}));
        lastErrorText = errJson?.error?.message || response.statusText;

        // If rate limit (429), break and return friendly error directly
        if (response.status === 429) {
          return NextResponse.json(
            {
              error: 'QUOTA_EXCEEDED',
              message: 'Google Gemini API-এর দৈনিক বা প্রতি মিনিটের ফ্রি রিকোয়েস্ট লিমিট শেষ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা সেটিংসে গিয়ে নতুন ব্যাকআপ API Key ব্যবহার করুন।'
            },
            { status: 429 }
          );
        }

        // If invalid key (400), don't retry other models
        if (response.status === 400 && lastErrorText.toLowerCase().includes('api_key')) {
          return NextResponse.json(
            {
              error: 'INVALID_API_KEY',
              message: 'প্রদত্ত Gemini API Key টি সঠিক নয় বা নিষ্ক্রিয়। অনুগ্রহ করে Google AI Studio থেকে সঠিক API Key সংগ্রহ করে সেভ করুন।'
            },
            { status: 400 }
          );
        }
      } catch (err) {
        lastErrorText = err instanceof Error ? err.message : 'Network error';
      }
    }

    // If all models failed
    return NextResponse.json(
      {
        error: 'API_ERROR',
        message: `Gemini API থেকে উত্তর পেতে সমস্যা হয়েছে (${lastErrorStatus || 'Network'}): ${lastErrorText || 'অনুগ্রহ করে ইন্টারনেট বা এপিআই কি যাচাই করুন।'}`
      },
      { status: lastErrorStatus || 500 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'INTERNAL_ERROR',
        message: error instanceof Error ? error.message : 'সার্ভারে অভ্যন্তরীণ ত্রুটি হয়েছে।'
      },
      { status: 500 }
    );
  }
}
