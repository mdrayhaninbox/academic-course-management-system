'use client';

import React, { useState } from 'react';
import {
  HelpCircle, BookOpen, Layers, Calendar, CalendarDays, ClipboardCheck,
  Users, BookMarked, Building2, AlertTriangle, Download, Upload,
  CheckCircle2, Search, ArrowRight, ShieldCheck, Sparkles, Filter,
  FileSpreadsheet, Sliders, ExternalLink, ChevronDown, ChevronUp, Info
} from 'lucide-react';
import { HELP_KNOWLEDGE_BASE, HelpTopic } from '@/lib/helpKnowledge';

interface UserGuideTabProps {
  onNavigateTab: (tabKey: any) => void;
  onOpenHelpModal: (key: string) => void;
}

interface GuideSection {
  id: string;
  tabKey: string;
  category: string;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  overview: string;
  boxes: {
    name: string;
    helpKey?: string;
    purpose: string;
    howTo: string[];
    connections: string;
  }[];
  adminTips: string[];
}

export default function UserGuideTab({
  onNavigateTab,
  onOpenHelpModal
}: UserGuideTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedSection, setExpandedSection] = useState<string | null>('dashboard');

  const guideSections: GuideSection[] = [
    {
      id: 'dashboard',
      tabKey: 'dashboard',
      category: 'core',
      badge: 'Tab 1 • Analytics & Live Status',
      title: 'ড্যাশবোর্ড ও রিয়েল-টাইম মনিটরিং (Dashboard)',
      subtitle: 'পুরো ১৮১ দিনের ৬ মাসের একাডেমিক প্রোগ্রামের লাইভ কন্ট্রোল সেন্টার',
      icon: <Layers className="w-5 h-5 text-indigo-400" />,
      overview: 'ড্যাশবোর্ড হলো সিস্টেমের মূল এক্সিকিউটিভ প্যানেল। এখানে প্রবেশ করলেই একনজরে আজকের তারিখের ক্লাস, কোর্স-ভিত্তিক দায়িত্বপ্রাপ্ত শিক্ষক, পুরো সেমিস্টারের সমাপ্তির হার, এবং শিক্ষকদের দৈনিক প্রাপ্যতা পর্যবেক্ষণ করা যায়।',
      boxes: [
        {
          name: '১. কি-মেট্রিক্স কার্ড (Key Statistics Cards)',
          helpKey: 'dashboard_metrics',
          purpose: 'মোট নির্ধারিত ক্লাস (৩,২৫৮), সম্পন্ন ক্লাস, অবশিষ্ট ক্লাস এবং সমাপ্তির শতকরা হার রিয়েল-টাইমে প্রদর্শন করা।',
          howTo: [
            'যেকোনো ক্লাসের স্ট্যাটাস Completed মার্ক হলে এখানে শতকরা হার স্বয়ংক্রিয়ভাবে বৃদ্ধি পায়।',
            'উপরে থাকা ফিল্টার ব্যবহার করলে কেবল ওই নির্দিষ্ট ফিল্টারের পরিসংখ্যান দেখায়।'
          ],
          connections: 'মাস্টার ক্লাস সেশন ডেটাবেজ ও ক্লাউড অডিট লগের সাথে সার্বক্ষণিক সংযুক্ত।'
        },
        {
          name: '২. ডেইলি স্পটলাইট (Daily Spotlight — আজকের ৫ কোর্স ও শিক্ষক)',
          helpKey: 'dashboard_spotlight',
          purpose: 'আজকের ৫টি মেইন কোর্সে (BCS, Bank, Primary, NTRCA, ১১-২০তম) কোন কোন শিক্ষক কোন বিষয়ে কোন রুমে ক্লাস নিচ্ছেন তা দেখানো।',
          howTo: [
            'আজকের তারিখ অনুযায়ী ৫টি কোর্সের কার্ড স্বয়ংক্রিয়ভাবে রেন্ডার হয়।',
            'ডানপাশের "Daily Schedule & A4 Print" বাটনে ক্লিক করে আজকের ফুল রুটিনে যাওয়া যায়।'
          ],
          connections: '১-শিক্ষক কোর্স-ডে ব্লক নিয়ম এবং ডেইলি রুটিন টেবিলের সাথে সংযুক্ত।'
        },
        {
          name: '৩. ডেইলি স্ট্যান্ডবাই ও ফ্যাকাল্টি কভারেজ (৭ দিনের বাটনসহ)',
          helpKey: 'dashboard_standby',
          purpose: 'সপ্তাহের ৭ দিন (শনি থেকে শুক্র) কতজন শিক্ষক এভেইলেবল এবং আজ কারা ক্লাসে আর কারা ফ্রি/স্ট্যান্ডবাই তা দেখা।',
          howTo: [
            'সপ্তাহের যেকোনো দিন দেখতে উপরে থাকা Sat, Sun, Mon, Tue, Wed, Thu, Fri বাটনে ক্লিক করুন।',
            'যেকোনো ফ্রি শিক্ষকের নামের ওপর ক্লিক করলে সেশন তালিকায় সরাসরি তার ক্লাস ফিল্টার হয়।'
          ],
          connections: 'শিক্ষকদের সাপ্তাহিক প্রাপ্যতা ম্যাট্রিক্স (OK কোড) এবং আজকের শিডিউলের সাথে সংযুক্ত।'
        },
        {
          name: '৪. গ্লোবাল ফিল্টার ও মাসিক প্রগ্রেস বার',
          helpKey: 'dashboard_filters',
          purpose: 'কোর্স, শিক্ষক, বিষয়, মাস, রুম বা স্ট্যাটাস সিলেক্ট করে সুনির্দিষ্ট তথ্য এক নজরে বের করা।',
          howTo: [
            'ড্রপডাউন সিলেক্ট করুন; রিসেট করতে "Reset All Filters" চাপুন।',
            'নিচের প্রগ্রেস বারে নভেম্বর ২০২৬ থেকে এপ্রিল ২০২৭ পর্যন্ত প্রতি মাসের সমাপ্তির অগ্রগতি দেখা যায়।'
          ],
          connections: 'পুরো সিস্টেমের সকল গ্রাফ, চার্ট ও সেশন রিপোর্টের সাথে সার্বক্ষণিক সিঙ্ক।'
        }
      ],
      adminTips: [
        'জরুরি ভিত্তিতে কোনো শিক্ষক অনুপস্থিত থাকলে "Daily Standby" বক্স থেকে একই বিষয়ের ফ্রি শিক্ষককে দ্রুত খুঁজে ক্লাসে দায়িত্ব দেওয়া যায়।',
        'ফিল্টার ব্যবহার করে নির্দিষ্ট কোর্সের রিপোর্ট দেখতে Course ফিল্টারে ক্লিক করুন।'
      ]
    },
    {
      id: 'daily',
      tabKey: 'daily',
      category: 'scheduling',
      badge: 'Tab 2 • Day-to-Day Execution',
      title: 'দৈনিক রুটিন ও ক্লাসরুম বোর্ড (Daily Routine & Print)',
      subtitle: '৫টি ক্লাসরুম (Room 101–105) ও ৪টি পিরিয়ডের দৈনিক শিডিউলিং ও A4 প্রিন্ট',
      icon: <Calendar className="w-5 h-5 text-sky-400" />,
      overview: 'প্রতিদিনের ক্লাস পরিচালনার জন্য এটি প্রধান ট্যাব। এই ট্যাবে ৫টি ক্লাসরুম ও ৪টি পিরিয়ডের গ্রিডে প্রতিটি ক্লাসের শিক্ষক, বিষয়, বই ও অধ্যায়ের তথ্য স্পষ্টভাবে দেখা যায় এবং ১ ক্লিকে স্ট্যাটাস আপডেট করা যায়।',
      boxes: [
        {
          name: '১. তারিখ নেভিগেশন ও ৭ দিনের কুইক বাটন',
          purpose: 'যেকোনো দিনের রুটিন দেখা ও দ্রুত পরিবর্তন করা।',
          howTo: [
            '"Prev Day" ও "Next Day" দিয়ে একদিন আগে বা পরে যান।',
            'ক্যালেন্ডার ইনপুট থেকে সরাসরি নির্দিষ্ট তারিখ বেছে নিন।',
            'সরাসরি ওই সপ্তাহের যেকোনো বারে যেতে "Sat, Sun, Mon, Tue, Wed, Thu, Fri" বাটনে ক্লিক করুন।'
          ],
          connections: 'একাডেমিক সেটআপের ১৮১ দিনের ক্যালেন্ডারের সাথে সংযুক্ত।'
        },
        {
          name: '২. ৫×৪ ক্লাসরুম ইন্টারঅ্যাক্টিভ গ্রিড (5 Rooms × 4 Periods)',
          helpKey: 'daily_routine_board',
          purpose: 'Room 101 থেকে 105 পর্যন্ত প্রতিটি পিরিয়ডের ক্লাস সরাসরি দেখা ও পরিচালনা করা।',
          howTo: [
            'ক্লাস শেষ হলে কার্ডের নিচের "Done" বাটনে ক্লিক করুন—মুহূর্তে Completed হয়ে যাবে।',
            '"Edit" আইকনে ক্লিক করে অন্য শিক্ষক বা রুমে বদলি করুন।'
          ],
          connections: 'রুম সেটআপ ও Firebase ক্লাউড ফায়ারস্টোরের সাথে লাইভ সিঙ্ক।'
        },
        {
          name: '৩. অফিসিয়াল A4 শিডিউল প্রিন্ট ও ডেইলি এক্সেল ডাউনলোড',
          purpose: 'অফিস বা ক্লাসরুমের নোটিশ বোর্ডে টাঙানোর জন্য এক ক্লিকে A4 সাইজের দৃষ্টিনন্দন শিডিউল প্রিন্ট করা।',
          howTo: [
            '"Print Daily Schedule (A4)" বাটনে ক্লিক করলে ব্রাউজারের প্রিন্ট ডায়ালগ ওপেন হবে।',
            '"Daily .xlsx" বাটনে ক্লিক করলে ওই দিনের ক্লাসগুলো এক্সেলে এক্সপোর্ট হবে।'
          ],
          connections: 'Excel ইঞ্জিন ও ব্রাউজার প্রিন্ট ইঞ্জিনের সাথে সংযুক্ত।'
        }
      ],
      adminTips: [
        'ক্লাসরুমের প্রিন্ট নেওয়ার পূর্বে "5×4 Room Grid" ভিউ সিলেক্ট করে প্রিন্ট দিন, এতে নোটিশ বোর্ডের জন্য নিখুঁত লেআউট তৈরি হয়।'
      ]
    },
    {
      id: 'weekly',
      tabKey: 'weekly',
      category: 'scheduling',
      badge: 'Tab 3 • Routine Structure',
      title: 'সাপ্তাহিক রুটিন কাঠামো ও ম্যাট্রিক্স (Weekly Routine)',
      subtitle: 'সপ্তাহের ৭ দিন ও ৪টি পিরিয়ডের স্ট্যান্ডার্ড টাইমটেবিল টেমপ্লেট',
      icon: <CalendarDays className="w-5 h-5 text-emerald-400" />,
      overview: 'সাপ্তাহিক রুটিন হলো সেই মূল ছক যেটির পুনরাবৃত্তির মাধ্যমে সম্পূর্ণ ৬ মাসের ক্যালেন্ডার স্বয়ংক্রিয়ভাবে সাজানো হয়েছে। কোন বারে কোন পিরিয়ডে কোন কোর্সের স্লট নির্ধারিত তা এখান থেকে দেখা যায়।',
      boxes: [
        {
          name: '১. সাপ্তাহিক কোর্স-স্লট টেবিল',
          helpKey: 'weekly_routine_grid',
          purpose: 'শনিবার থেকে শুক্রবার পর্যন্ত প্রতিটি দিনে P1, P2, P3 ও P4 পিরিয়ডে নির্ধারিত কোর্সের বিন্যাস দেখানো।',
          howTo: [
            'উপরে কোর্স ফিল্টার সিলেক্ট করে একক কোনো কোর্সের সাপ্তাহিক রুটিন আলাদাভাবে দেখা যায়।'
          ],
          connections: 'Excel শিট 04. Master Schedule-এর সাথে সরাসরি সম্পৃক্ত।'
        }
      ],
      adminTips: [
        'কোর্সের ক্লাস কোন কোন দিন বেশি বা কম তা বুঝতে এই সাপ্তাহিক ছকটি পর্যালোচনা করুন।'
      ]
    },
    {
      id: 'sessions',
      tabKey: 'sessions',
      category: 'scheduling',
      badge: 'Tab 4 • Bulk Operations',
      title: 'মাস্টার ক্লাস সেশন ও ব্যাচ অ্যাকশন (All Class Sessions)',
      subtitle: '৩,২৫৮টি ক্লাসের সমন্বিত ডেটাবেজ, মাল্টি-সিলেক্ট ও এক ক্লিকে বাল্ক অ্যাকশন',
      icon: <ClipboardCheck className="w-5 h-5 text-amber-400" />,
      overview: 'সেমিস্টারের শুরু থেকে শেষ পর্যন্ত ৩,২৫৮টি ক্লাসের প্রতিটি ক্লাসের রেকর্ড এখানে টেবিল আকারে সাজানো রয়েছে। এখান থেকে একসাথে শত শত ক্লাসের স্ট্যাটাস পরিবর্তন করা যায়।',
      boxes: [
        {
          name: '১. ব্যাচ অ্যাকশন টুলবার (Batch Action Bar)',
          helpKey: 'sessions_master_table',
          purpose: 'একাধিক ক্লাস সিলেক্ট করে একসাথে স্ট্যাটাস পরিবর্তন করা।',
          howTo: [
            'টেবিলের প্রথম কলামের চেকবক্স দিয়ে ক্লাস নির্বাচন করুন (বা উপরের Select All চাপুন)।',
            'উপরে ভেসে ওঠা টুলবার থেকে "Mark Completed", "Rescheduled", বা "Cancelled" চাপুন।'
          ],
          connections: 'সরাসরি ক্লাউড ফায়ারস্টোরে ব্যাচ ট্রানজ্যাকশন হিসেবে সেভ হয়।'
        },
        {
          name: '২. উন্নত অনুসন্ধান ও পেজিনেশন',
          purpose: 'যেকোনো ক্লাস আইডি, শিক্ষক বা বিষয়ের নাম দিয়ে এক সেকেন্ডে ক্লাস খুঁজে বের করা।',
          howTo: [
            'সার্চ বারে শিক্ষকের নাম বা বিষয়ের নাম লিখুন।',
            'নিচে প্রতি পেজে ৫০, ১০০ বা ২৫০টি রো প্রদর্শনের অপশন রয়েছে।'
          ],
          connections: 'ক্লাসের অডিট লগ ও সেশন হিস্টোরির সাথে সংযুক্ত।'
        }
      ],
      adminTips: [
        'মাস শেষে কোনো বিষয়ের সব ক্লাস একসাথে কমপ্লিট করতে কোর্স ও বিষয় ফিল্টার করে "Select All" দিয়ে বাল্ক মার্কিং করুন।'
      ]
    },
    {
      id: 'content',
      tabKey: 'content',
      category: 'academics',
      badge: 'Tab 5 • Curriculum Traceability',
      title: 'কোর্স কনটেন্ট ও সিলেবাস ম্যানেজার (Course Content & Syllabus)',
      subtitle: 'কোর্স → বই → অধ্যায় → টপিক ও সাব-টপিক সম্পূর্ণ ট্রেসেবিলিটি',
      icon: <BookOpen className="w-5 h-5 text-sky-400" />,
      overview: 'বিদ্যাবাড়ির ৫টি মূল কোর্সের সম্পূর্ণ সিলেবাসের ডিজিটাল সংস্করণ। ৪৪টি বই, ৬৩৯টি অধ্যায় এবং ৮৯৩টি টপিক এখানে নির্ভুলভাবে বিন্যস্ত রয়েছে।',
      boxes: [
        {
          name: '১. কোর্স ও বই সিলেক্টর পিলস',
          helpKey: 'course_content_syllabus',
          purpose: 'যেকোনো কোর্স নির্বাচন করে তার অধীনে থাকা বইগুলো ব্রাউজ করা।',
          howTo: [
            'কোর্সের নামে ক্লিক করুন → নিচে ওই কোর্সের বইগুলোর কার্ড চলে আসবে।',
            'বই সিলেক্ট করলে তার ভেতরের সকল অধ্যায় ও টপিক এক্সপ্যান্ড হবে।'
          ],
          connections: 'অরিজিনাল ৫টি .docx ফাইল ও Excel শিট 08. Books & TOC-এর সাথে সংযুক্ত।'
        },
        {
          name: '২. নতুন বই, অধ্যায় ও টপিক সংযোজন',
          purpose: 'সিলেবাসে নতুন বই বা অধ্যায় যোগ করা এবং টপিক এডিট করা।',
          howTo: [
            'উপরে "+ Add Book" বাটনে ক্লিক করে নতুন বই যুক্ত করুন।',
            'বইয়ের ভেতরে "+ Add Chapter" বা "+ Add Topic" দিয়ে নতুন অধ্যায় ও সাব-টপিক যোগ করুন।'
          ],
          connections: 'সরাসরি ফায়ারবেস ক্লাউডে সেভ হয়।'
        },
        {
          name: '৩. ক্লাসের সাথে টপিক অ্যাসাইন (Topic Traceability)',
          purpose: 'কোন ক্লাসে কোন টপিক পড়ানো হবে তা নির্ধারণ করা।',
          howTo: [
            'টপিকের পাশে থাকা "Assign to Class" বাটনে ক্লিক করে রুটিনের নির্দিষ্ট ক্লাসের সাথে টপিক লিঙ্ক করুন।'
          ],
          connections: 'ডেইলি ও মাস্টার রুটিনের টপিক ট্রেসেবিলিটির সাথে সংযুক্ত।'
        }
      ],
      adminTips: [
        'সিলেবাসে কোনো টপিক আপডেট করলে স্বয়ংক্রিয়ভাবে সংশ্লিষ্ট ক্লাসের বিবরণীতেও তা প্রতিফলিত হয়।'
      ]
    },
    {
      id: 'teachers',
      tabKey: 'teachers',
      category: 'faculty',
      badge: 'Tab 6 • Faculty Governance',
      title: 'শিক্ষক ও সাপ্তাহিক প্রাপ্যতা ম্যাট্রিক্স (Faculty Availability)',
      subtitle: 'সকল শিক্ষকের প্রাপ্যতা কোড (OK, Limit, Busy, Unverified) ও প্রোফাইল',
      icon: <Users className="w-5 h-5 text-emerald-400" />,
      overview: 'সকল শিক্ষকের সাপ্তাহিক প্রাপ্যতা এখানে সমন্বিত। অফিসিয়াল শিডিউল ইমেজের সাথে মিলিয়ে শিক্ষকদের প্রাপ্যতা যাচাই করা হয়েছে, যার ওপর ভিত্তি করে রুটিনে শিক্ষক বরাদ্দ দেওয়া হয়।',
      boxes: [
        {
          name: '১. ৭ দিনের প্রাপ্যতা গ্রিড (Weekly Availability Grid)',
          helpKey: 'teacher_availability_matrix',
          purpose: 'শনি থেকে শুক্র কোন দিন কোন শিক্ষক ক্লাসের জন্য তৈরি (OK) তা যাচাই করা।',
          howTo: [
            'টেবিলে সবুজ রঙের "OK" মানে ওই শিক্ষক ওই দিন ক্লাসের জন্য প্রস্তুত।',
            '"Limit" মানে সীমিত প্রাপ্যতা এবং "Busy" মানে তিনি অন্য দায়িত্বে ব্যস্ত।'
          ],
          connections: 'Excel শিট 02. Teacher Availability ও কনফ্লিক্ট ইঞ্জিনের সাথে সংযুক্ত।'
        },
        {
          name: '২. শিক্ষক সংযোজন ও এডিট (Teacher Manager Modal)',
          purpose: 'নতুন শিক্ষক যুক্ত করা বা বিদ্যমান শিক্ষকের বিষয় গ্রুপ ও ফোন নম্বর এডিট করা।',
          howTo: [
            'উপরে "+ Add Teacher" বাটনে ক্লিক করে নাম, আইডি ও বিষয় গ্রুপ দিয়ে শিক্ষক যোগ করুন।',
            'যেকোনো শিক্ষকের রো-তে "Edit" বাটনে ক্লিক করে তার প্রাপ্যতা কোড পরিবর্তন করুন।'
          ],
          connections: 'সমগ্র সেশন ডেটাবেজের Teacher ড্রপডাউনের সাথে সংযুক্ত।'
        }
      ],
      adminTips: [
        'কোনো শিক্ষক ছুটি নিলে বা দিন পরিবর্তন করলে এখানে তার প্রাপ্যতা আপডেট করুন—কনফ্লিক্ট ইঞ্জিন সাথে সাথে সতর্ক করবে।'
      ]
    },
    {
      id: 'conflicts',
      tabKey: 'conflicts',
      category: 'audit',
      badge: 'Tab 7 • Quality & Audit Assurance',
      title: 'কনফ্লিক্ট ইঞ্জিন ও সিস্টেম অডিট লগ (Conflicts & Audit Log)',
      subtitle: 'ডাবল বুকিং প্রতিরোধ, ছুটির দিনে ক্লাস ডিটেকশন ও পরিবর্তনের পূর্ণাঙ্গ ইতিহাস',
      icon: <ShieldCheck className="w-5 h-5 text-rose-400" />,
      overview: 'সিস্টেমের স্বয়ংক্রিয় গার্ডিয়ান। এটি রুটিনের প্রতিটি ক্লাস সার্বক্ষণিকভাবে বিশ্লেষণ করে যাতে কোনো শিক্ষক বা রুমে ওভারল্যাপ না ঘটে এবং সকল পরিবর্তন অডিট ট্রেইলে সংরক্ষণ করে।',
      boxes: [
        {
          name: '১. রুটিন কনফ্লিক্ট মনিটর',
          helpKey: 'conflicts_audit',
          purpose: 'রুম কনফ্লিক্ট, শিক্ষক কনফ্লিক্ট, এবং ছুটির দিনের অসঙ্গতি ডিটেক্ট করা।',
          howTo: [
            'কনফ্লিক্ট সংখ্যা "0 Critical" থাকা মানে রুটিন শতভাগ ত্রুটিহীন।',
            'কোনো কনফ্লিক্ট দেখা দিলে লাল বক্সে ক্লিক করে সংশ্লিষ্ট ক্লাসটি অবিলম্বে রিশিডিউল করুন।'
          ],
          connections: 'রুম, শিক্ষক এবং ছুটির ডেটাবেজের সাথে ক্রস-চেকিং লজিক।'
        },
        {
          name: '২. পূর্ণাঙ্গ অডিট হিস্টোরি (System Audit Log)',
          purpose: 'কোন ক্লাসে কে, কখন, কী পরিবর্তন করেছেন তা ট্র্যাক করা।',
          howTo: [
            'প্রতিটি পরিবর্তনের তারিখ, এডিটর (Admin), পূর্ববর্তী মান এবং নতুন মান অডিট টেবিলে সংরক্ষিত থাকে।'
          ],
          connections: 'ক্লাউড ফায়ারস্টোর Audit Log কালেকশনের সাথে সার্বক্ষণিক সিঙ্ক।'
        }
      ],
      adminTips: [
        'এক্সেল ইমপোর্টের পর কনফ্লিক্ট ট্যাবে এসে যাচাই করে নিন কোনো অপ্রত্যাশিত ওভারল্যাপ তৈরি হয়েছে কিনা।'
      ]
    },
    {
      id: 'sync',
      tabKey: 'sync',
      category: 'sync',
      badge: 'Tab 8 • Excel 2021 & Cloud Engine',
      title: 'এক্সেল ইমপোর্ট/এক্সপোর্ট ও ক্লাউড ডেটা সিঙ্ক (Excel & Cloud Sync)',
      subtitle: 'Complete_Academic_Management_System.xlsx ও Firebase Cloud Firestore ইন্টিগ্রেশন',
      icon: <FileSpreadsheet className="w-5 h-5 text-emerald-400" />,
      overview: 'ওয়েব অ্যাপ ও অফলাইন এক্সেল ফাইলের মধ্যে দ্বিমুখী সিঙ্ক সুবিধা। আপনি চাইলে পুরো ডেটাবেজ এক্সেলে ডাউনলোড করে অফলাইনে কাজ করতে পারেন এবং আবার ওয়েবে ইমপোর্ট করতে পারেন।',
      boxes: [
        {
          name: '১. মাস্টার এক্সেল এক্সপোর্ট (.xlsx)',
          helpKey: 'excel_sync_tools',
          purpose: '৮টি প্রফেশনাল শিটসহ পূর্ণাঙ্গ এক্সেল ফাইল এক ক্লিকে ডাউনলোড করা।',
          howTo: [
            'হেডারের "Export .xlsx" বাটনে ক্লিক করুন।',
            'কয়েক সেকেন্ডের মধ্যে সব ফর্মুলা ও ফরম্যাটিং সহ মাস্টার এক্সেল ফাইল ডাউনলোড হয়ে যাবে।'
          ],
          connections: 'এক্সেল শিট 01 থেকে 08 পর্যন্ত সকল ডেটা জেনারেট করে।'
        },
        {
          name: '২. এক্সেল ফাইল ইমপোর্ট (.xlsx)',
          purpose: 'অফলাইনে এক্সেলে করা যেকোনো পরিবর্তন ওয়েবে লোড করা।',
          howTo: [
            'হেডারের "Import .xlsx" বাটনে ক্লিক করুন।',
            'আপনার ফাইল ড্রপ করুন; সিস্টেম প্রিভিউতে দেখাবে কোন কোন রো পরিবর্তিত হয়েছে।',
            '"Apply & Sync Changes" চাপলে মুহূর্তেই পরিবর্তনগুলো ক্লাউডে সেভ হবে।'
          ],
          connections: 'ক্লায়েন্ট-সাইড এক্সেল পার্সার ও ফায়ারস্টোর রিয়েল-টাইম ইঞ্জিন।'
        }
      ],
      adminTips: [
        'এক্সেল এডিট করার সময় কলামের নাম পরিবর্তন করবেন না, যাতে স্বয়ংক্রিয় ম্যাপিং নিখুঁত থাকে।'
      ]
    }
  ];

  const filteredSections = guideSections.filter(sec => {
    if (selectedCategory !== 'all' && sec.category !== selectedCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.subtitle.toLowerCase().includes(q) ||
      sec.overview.toLowerCase().includes(q) ||
      sec.boxes.some(b => b.name.toLowerCase().includes(q) || b.purpose.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1B365D] via-[#173258] to-[#0B132B] text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/30 text-sky-200 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Biddabari Academic Management System
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            ব্যবহারকারী নির্দেশিকা ও অপারেশন ম্যানুয়াল (Complete User Guide)
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed font-normal">
            প্রতিটি ট্যাব, সেকশন এবং বক্সের উদ্দেশ্য, ব্যবহারের সুনির্দিষ্ট নিয়ম ও আন্তঃসম্পর্ক (Dependencies) এখানে বিস্তারিত সাজানো হয়েছে। যেকোনো বক্সের নিচে থাকা <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-500 text-white font-mono text-[10px] font-bold">?</span> আইকনে ক্লিক করেও তাৎক্ষণিক সহায়তা পেতে পারেন।
          </p>

          {/* Search Box */}
          <div className="pt-2">
            <div className="relative max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="গাইড সার্চ করুন (যেমন: ড্যাশবোর্ড, রুটিন, শিক্ষক প্রাপ্যতা, এক্সেল ইমপোর্ট...)"
                className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-3 text-xs text-slate-300 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Category Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        {[
          { key: 'all', label: 'সবগুলো ট্যাব (All Modules)' },
          { key: 'core', label: '📊 ড্যাশবোর্ড ও অ্যানালিটিক্স' },
          { key: 'scheduling', label: '📅 রুটিন ও শিডিউলিং' },
          { key: 'academics', label: '📚 সিলেবাস ও বই' },
          { key: 'faculty', label: '👨‍🏫 শিক্ষক ও প্রাপ্যতা' },
          { key: 'audit', label: '🛡️ কনফ্লিক্ট ও অডিট' },
          { key: 'sync', label: '📥 এক্সেল ও ক্লাউড সিঙ্ক' }
        ].map(cat => (
          <button
            key={cat.key}
            onClick={() => setSelectedCategory(cat.key)}
            className={`px-3.5 py-2 rounded-xl transition ${
              selectedCategory === cat.key
                ? 'bg-[#1B365D] text-white font-bold shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* 3. Sections Accordions & Cards */}
      <div className="space-y-4">
        {filteredSections.map(sec => {
          const isExpanded = expandedSection === sec.id;
          return (
            <div
              key={sec.id}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden transition"
            >
              {/* Accordion Header */}
              <div
                onClick={() => setExpandedSection(isExpanded ? null : sec.id)}
                className="p-5 sm:p-6 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition select-none"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 shrink-0 mt-0.5">
                    {sec.icon}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                      {sec.badge}
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {sec.title}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {sec.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onNavigateTab(sec.tabKey);
                    }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 transition"
                  >
                    ট্যাবে যান <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="p-2 rounded-xl text-slate-400 hover:text-slate-700">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Accordion Content */}
              {isExpanded && (
                <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-slate-100 space-y-5 animate-in fade-in duration-200">
                  {/* Overview box */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-[#1B365D]">মডিউল ভূমিকা: </span>
                    {sec.overview}
                  </div>

                  {/* Individual Boxes Grid */}
                  <div className="space-y-3">
                    <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                      এই ট্যাবের অন্তর্ভুক্ত প্রতিটি বক্স ও সেকশনের কাজের বিবরণ:
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {sec.boxes.map((box, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-200 p-4 bg-white hover:border-indigo-300 transition shadow-2xs space-y-2.5 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                              <h4 className="font-bold text-xs sm:text-[13px] text-[#1B365D]">
                                {box.name}
                              </h4>
                              {box.helpKey && (
                                <button
                                  type="button"
                                  onClick={() => onOpenHelpModal(box.helpKey!)}
                                  className="w-5 h-5 rounded-full bg-sky-100 hover:bg-sky-600 text-sky-700 hover:text-white font-mono text-[10px] font-black flex items-center justify-center transition shrink-0"
                                  title="এই বক্সের পপআপ তথ্য দেখুন"
                                >
                                  ?
                                </button>
                              )}
                            </div>

                            <div className="space-y-1.5 text-xs">
                              <div>
                                <span className="font-bold text-slate-800">🎯 মূল কাজ: </span>
                                <span className="text-slate-600">{box.purpose}</span>
                              </div>

                              <div>
                                <span className="font-bold text-slate-800">⚙️ কীভাবে কাজ করে:</span>
                                <ul className="list-disc pl-4 space-y-0.5 text-slate-600 mt-1">
                                  {box.howTo.map((h, i) => (
                                    <li key={i}>{h}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 text-[11px] text-emerald-800 bg-emerald-50/60 p-2 rounded-xl flex items-start gap-1.5 font-medium">
                            <span className="font-bold shrink-0">🔗 সম্পৃক্ততা:</span>
                            <span>{box.connections}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Admin Pro Tips */}
                  {sec.adminTips.length > 0 && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-xs text-amber-950">
                      <div className="font-bold text-amber-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        অ্যাডমিন প্রো-টিপস ও সেরা অনুশীলন (Admin Pro Tips):
                      </div>
                      <ul className="list-disc pl-5 space-y-1">
                        {sec.adminTips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Navigation Button */}
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => onNavigateTab(sec.tabKey)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1B365D] hover:bg-[#132847] text-white text-xs font-bold shadow-xs transition"
                    >
                      সরাসরি {sec.title.split('(')[0]} ট্যাবে যান <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. Complete Help Index & FAQ Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-100 flex items-center justify-center text-sky-700">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              সকল কার্ড ও বক্সের <span className="font-mono text-indigo-600 font-black">?</span> হেল্প ইনডেক্স (Instant Help Topics)
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              সিস্টেমের যেকোনো প্রধান কার্ডের নিচে থাকা <span className="font-bold text-sky-600">?</span> চিহ্নে ক্লিক করলে যা যা তথ্য দেখতে পাবেন, তা নিচে তালিকাভুক্ত করা হয়েছে:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.values(HELP_KNOWLEDGE_BASE).map(topic => (
            <button
              key={topic.key}
              onClick={() => onOpenHelpModal(topic.key)}
              className="p-3.5 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition space-y-1.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                    {topic.tabName}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center">
                    ?
                  </span>
                </div>
                <h4 className="font-bold text-xs text-slate-900 mt-1">
                  {topic.title}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                  {topic.purpose}
                </p>
              </div>
              <div className="text-[10px] font-bold text-indigo-700 flex items-center gap-1 pt-1">
                বিস্তারিত পড়ুন <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
