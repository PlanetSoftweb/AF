import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Wand2, Check, Palette, ArrowRight, Eye, Rocket, FileText, List, Zap, Type, Layers, Paintbrush, Stars, Download, Boxes } from 'lucide-react';
import { HexColorPicker } from 'react-colorful';
import { generateFormWithGemini } from '../../lib/geminiService';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useFormStore } from '../../store/formStore';
import { useAuthStore } from '../../store/authStore';

interface AIFormDeveloperProps {
  isOpen: boolean;
  onClose: () => void;
}

type Stage = 'input' | 'plan' | 'building' | 'preview';

const colorThemes = [
  { name: 'Ocean', bg: '#ffffff', text: '#1e293b', button: '#0ea5e9', accent: '#38bdf8', gradient: 'from-cyan-500 to-blue-600' },
  { name: 'Sunset', bg: '#ffffff', text: '#1e293b', button: '#f97316', accent: '#fb923c', gradient: 'from-orange-500 to-pink-600' },
  { name: 'Forest', bg: '#ffffff', text: '#1e293b', button: '#10b981', accent: '#34d399', gradient: 'from-emerald-500 to-teal-600' },
  { name: 'Royal', bg: '#ffffff', text: '#1e293b', button: '#8b5cf6', accent: '#a78bfa', gradient: 'from-violet-500 to-purple-600' },
  { name: 'Rose', bg: '#ffffff', text: '#1e293b', button: '#ec4899', accent: '#f472b6', gradient: 'from-pink-500 to-rose-600' },
  { name: 'Night', bg: '#0f172a', text: '#f1f5f9', button: '#3b82f6', accent: '#60a5fa', gradient: 'from-slate-700 to-slate-900' },
  { name: 'Custom', bg: '#ffffff', text: '#1e293b', button: '#8b5cf6', accent: '#a78bfa', gradient: 'from-purple-500 to-pink-600' },
];

const fonts = [
  { name: 'Inter', value: 'Inter, system-ui, sans-serif' },
  { name: 'Roboto', value: 'Roboto, sans-serif' },
  { name: 'Poppins', value: 'Poppins, sans-serif' },
  { name: 'Playfair', value: 'Playfair Display, serif' },
  { name: 'Mono', value: 'JetBrains Mono, monospace' },
];

const buildSteps = [
  { 
    id: 'receiving', 
    title: 'Receiving Request', 
    icon: Download, 
    description: 'Processing your requirements',
    gradient: 'from-indigo-500 to-blue-500',
    duration: 800
  },
  { 
    id: 'planning', 
    title: 'Generate Plan', 
    icon: FileText, 
    description: 'Analyzing form structure',
    gradient: 'from-blue-500 to-cyan-500',
    duration: 1200
  },
  { 
    id: 'elements', 
    title: 'Add Elements', 
    icon: Layers, 
    description: 'Creating form fields',
    gradient: 'from-cyan-500 to-teal-500',
    duration: 1500
  },
  { 
    id: 'building', 
    title: 'Build Form', 
    icon: Boxes, 
    description: 'Assembling components',
    gradient: 'from-teal-500 to-green-500',
    duration: 1800
  },
  { 
    id: 'styling', 
    title: 'Add Style', 
    icon: Paintbrush, 
    description: 'Applying theme and colors',
    gradient: 'from-purple-500 to-pink-500',
    duration: 1500
  },
  { 
    id: 'final', 
    title: 'Final Touch', 
    icon: Stars, 
    description: 'Polishing and optimizing',
    gradient: 'from-orange-500 to-yellow-500',
    duration: 2500
  },
];

export const AIFormDeveloper: React.FC<AIFormDeveloperProps> = ({ isOpen, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [selectedTheme, setSelectedTheme] = useState(colorThemes[0]);
  const [selectedFont, setSelectedFont] = useState(fonts[0]);
  const [customColor, setCustomColor] = useState('#8b5cf6');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [stage, setStage] = useState<Stage>('input');
  const [loading, setLoading] = useState(false);
  const [generatedForm, setGeneratedForm] = useState<any>(null);
  const [formPlan, setFormPlan] = useState<any>(null);
  const [currentBuildStep, setCurrentBuildStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  
  const navigate = useNavigate();
  const { saveForm } = useFormStore();
  const { user } = useAuthStore();

  const generatePlan = async () => {
    if (!user) {
      toast.error('Please sign in to generate forms');
      navigate('/login');
      return;
    }

    if (!prompt.trim()) {
      toast.error('Please describe your form');
      return;
    }

    try {
      setLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const plan = {
        title: prompt.split(' ').slice(0, 4).join(' ').replace(/[^\w\s]/gi, ''),
        description: `Form for ${prompt}`,
        estimatedFields: Math.floor(Math.random() * 5) + 5,
        fields: [
          { name: 'Name', type: 'text', required: true },
          { name: 'Email', type: 'email', required: true },
          ...Array(Math.floor(Math.random() * 4) + 2).fill(null).map((_, i) => ({
            name: `Field ${i + 1}`,
            type: ['text', 'textarea', 'select', 'checkbox'][Math.floor(Math.random() * 4)],
            required: Math.random() > 0.5
          }))
        ]
      };
      
      setFormPlan(plan);
      setStage('plan');
      toast.success('Plan ready!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate plan');
    } finally {
      setLoading(false);
    }
  };

  const handleBuild = async () => {
    try {
      setStage('building');
      setLoading(true);
      setCurrentBuildStep(0);
      setCompletedSteps([]);

      // Start generating form in parallel with animation
      const formPromise = generateFormWithGemini(prompt);

      // Execute each step with its specific duration
      for (let i = 0; i < buildSteps.length; i++) {
        setCurrentBuildStep(i);
        await new Promise(resolve => setTimeout(resolve, buildSteps[i].duration));
        setCompletedSteps(prev => [...prev, buildSteps[i].id]);
      }

      // Wait for the actual form generation to complete
      try {
        const formStructure = await formPromise;
        
        formStructure.style = {
          backgroundColor: selectedTheme.name === 'Custom' ? '#ffffff' : selectedTheme.bg,
          textColor: selectedTheme.text,
          buttonColor: selectedTheme.name === 'Custom' ? customColor : selectedTheme.button,
          borderRadius: '0.75rem',
          fontFamily: selectedFont.value,
        };

        setGeneratedForm(formStructure);
        setLoading(false);
        
        // Only move to preview after form is ready
        setStage('preview');
        setCurrentBuildStep(0);
        setCompletedSteps([]);
        
        toast.success('Form created successfully!');
      } catch (formError: any) {
        toast.error(formError.message || 'Failed to generate form');
        setStage('plan');
        setLoading(false);
        setCurrentBuildStep(0);
        setCompletedSteps([]);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to start form generation');
      setStage('plan');
      setLoading(false);
      setCurrentBuildStep(0);
      setCompletedSteps([]);
    }
  };

  const handleOpenBuilder = async () => {
    if (!generatedForm) return;

    try {
      const formId = await saveForm({
        ...generatedForm,
        userId: user?.uid,
      });

      toast.success('Opening builder...');
      onClose();
      navigate(`/builder/${formId}`);
    } catch (error) {
      toast.error('Failed to save form');
    }
  };

  const handleReset = () => {
    setStage('input');
    setGeneratedForm(null);
    setFormPlan(null);
    setCurrentBuildStep(0);
    setCompletedSteps([]);
    setPrompt('');
  };

  const examplePrompts = [
    'Customer feedback survey',
    'Job application form',
    'Event registration',
    'Contact form',
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            {/* Improved Compact Build Animation */}
            {stage === 'building' && loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-white z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
              >
                <div className="w-full max-w-md">
                  {/* Compact Header */}
                  <div className="text-center mb-6">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3 }}
                      className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 mb-3"
                    >
                      <Sparkles className="w-6 h-6 text-white" />
                    </motion.div>
                    <motion.h2 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="text-lg sm:text-xl font-bold text-gray-900 mb-1"
                    >
                      Creating Your Form
                    </motion.h2>
                    <motion.p 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="text-xs sm:text-sm text-gray-500"
                    >
                      Building with AI precision
                    </motion.p>
                  </div>

                  {/* Compact Build Steps */}
                  <div className="space-y-3">
                    {buildSteps.map((step, index) => {
                      const isCompleted = completedSteps.includes(step.id);
                      const isActive = currentBuildStep === index && !isCompleted;

                      return (
                        <motion.div
                          key={step.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="relative"
                        >
                          <div className={`relative overflow-hidden rounded-lg border transition-all duration-300 ${
                            isCompleted 
                              ? 'border-green-400 bg-green-50' 
                              : isActive
                              ? 'border-purple-300 bg-purple-50'
                              : 'border-gray-200 bg-gray-50'
                          }`}>
                            <div className="p-3 sm:p-4 flex items-center gap-3">
                              {/* Compact Icon */}
                              <div className="flex-shrink-0">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                                  isCompleted 
                                    ? 'bg-green-500' 
                                    : isActive
                                    ? `bg-gradient-to-br ${step.gradient}`
                                    : 'bg-gray-300'
                                }`}>
                                  {isCompleted ? (
                                    <motion.div
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      transition={{ duration: 0.2 }}
                                    >
                                      <Check className="w-5 h-5 text-white" />
                                    </motion.div>
                                  ) : (
                                    <step.icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                                  )}
                                </div>
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <h3 className={`font-semibold text-sm ${
                                  isCompleted ? 'text-green-700' : isActive ? 'text-gray-900' : 'text-gray-500'
                                }`}>
                                  {step.title}
                                </h3>
                                <p className={`text-xs mt-0.5 ${
                                  isCompleted ? 'text-green-600' : isActive ? 'text-gray-600' : 'text-gray-400'
                                }`}>
                                  {step.description}
                                </p>
                              </div>

                              {/* Status */}
                              <div className="flex-shrink-0">
                                {isCompleted ? (
                                  <span className="inline-flex items-center px-2 py-1 rounded-md bg-green-500 text-white text-xs font-medium">
                                    Done
                                  </span>
                                ) : isActive ? (
                                  <motion.div
                                    animate={{ opacity: [0.5, 1, 0.5] }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-gradient-to-r ${step.gradient} text-white text-xs font-medium`}
                                  >
                                    <motion.div
                                      animate={{ rotate: 360 }}
                                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                      className="w-3 h-3 border-2 border-white border-t-transparent rounded-full"
                                    />
                                    <span className="hidden sm:inline">Building</span>
                                  </motion.div>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-1 rounded-md bg-gray-200 text-gray-500 text-xs font-medium">
                                    Pending
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Progress Bar */}
                            {isActive && (
                              <motion.div
                                className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r ${step.gradient}`}
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{ duration: 2 }}
                                style={{ transformOrigin: 'left' }}
                              />
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                    
                    {/* Final Processing State - shown when all steps are done but waiting for API */}
                    {completedSteps.length === buildSteps.length && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="relative"
                      >
                        <div className="relative overflow-hidden rounded-lg border border-blue-400 bg-gradient-to-br from-blue-50 to-purple-50">
                          <div className="p-3 sm:p-4 flex items-center gap-3">
                            <div className="flex-shrink-0">
                              <motion.div
                                animate={{ 
                                  rotate: 360,
                                  scale: [1, 1.1, 1]
                                }}
                                transition={{ 
                                  rotate: { duration: 2, repeat: Infinity, ease: "linear" },
                                  scale: { duration: 1.5, repeat: Infinity }
                                }}
                                className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center"
                              >
                                <Sparkles className="w-5 h-5 text-white" />
                              </motion.div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-sm text-blue-900">
                                Processing AI Response
                              </h3>
                              <p className="text-xs mt-0.5 text-blue-700">
                                Finalizing your form structure...
                              </p>
                            </div>
                            <div className="flex-shrink-0">
                              <motion.div
                                animate={{ opacity: [0.4, 1, 0.4] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="flex gap-1"
                              >
                                <motion.div 
                                  animate={{ y: [0, -4, 0] }}
                                  transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                                  className="w-1.5 h-1.5 rounded-full bg-blue-500"
                                />
                                <motion.div 
                                  animate={{ y: [0, -4, 0] }}
                                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
                                  className="w-1.5 h-1.5 rounded-full bg-purple-500"
                                />
                                <motion.div 
                                  animate={{ y: [0, -4, 0] }}
                                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
                                  className="w-1.5 h-1.5 rounded-full bg-pink-500"
                                />
                              </motion.div>
                            </div>
                          </div>
                          <motion.div
                            className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"
                            animate={{ 
                              x: ['-100%', '100%']
                            }}
                            transition={{ 
                              duration: 1.5, 
                              repeat: Infinity,
                              ease: "linear"
                            }}
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Compact Overall Progress */}
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="mt-6 p-4 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border border-blue-200"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-medium text-gray-700">
                        {completedSteps.length === buildSteps.length ? '🎨 Processing...' : 'Overall Progress'}
                      </span>
                      <motion.span 
                        key={completedSteps.length}
                        initial={{ scale: 1.2, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={`text-sm font-bold ${
                          completedSteps.length === buildSteps.length ? 'text-blue-600' : 'text-purple-600'
                        }`}
                      >
                        {Math.round((completedSteps.length / buildSteps.length) * 100)}%
                      </motion.span>
                    </div>
                    <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div
                        className={`absolute inset-0 rounded-full ${
                          completedSteps.length === buildSteps.length 
                            ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500' 
                            : 'bg-gradient-to-r from-purple-500 to-blue-500'
                        }`}
                        initial={{ width: '0%' }}
                        animate={{ width: `${(completedSteps.length / buildSteps.length) * 100}%` }}
                        transition={{ duration: 0.4 }}
                      />
                      {completedSteps.length === buildSteps.length && (
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                          animate={{ x: ['-100%', '200%'] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                        />
                      )}
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* Compact Header */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-white" />
                <div>
                  <h2 className="text-sm font-bold text-white">AI Form Generator</h2>
                  <p className="text-xs text-purple-100">
                    {stage === 'input' && 'Describe your form'}
                    {stage === 'plan' && 'Review plan'}
                    {stage === 'building' && (completedSteps.length === buildSteps.length ? 'Processing AI...' : 'Building...')}
                    {stage === 'preview' && 'Ready!'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                disabled={loading}
                className="p-1.5 hover:bg-white/20 rounded-lg transition-all text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mini Progress */}
            <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 max-w-2xl mx-auto">
                {[
                  { key: 'input', icon: FileText },
                  { key: 'plan', icon: List },
                  { key: 'building', icon: Zap },
                  { key: 'preview', icon: Check },
                ].map((step, index, array) => {
                  const isActive = stage === step.key;
                  const isPast = ['input', 'plan', 'building', 'preview'].indexOf(stage) > index;
                  
                  return (
                    <React.Fragment key={step.key}>
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                        isActive 
                          ? 'bg-purple-600 text-white scale-110' 
                          : isPast
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                      }`}>
                        <step.icon className="w-3 h-3" />
                      </div>
                      {index < array.length - 1 && (
                        <div className={`flex-1 h-0.5 ${isPast ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'}`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto">
              <AnimatePresence mode="wait">
                {/* Input Stage */}
                {stage === 'input' && (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-4 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Describe your form
                      </label>
                      <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Example: Customer survey with name, email, rating, and feedback..."
                        rows={4}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
                        disabled={loading}
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Examples</p>
                      <div className="grid grid-cols-2 gap-2">
                        {examplePrompts.map((example, i) => (
                          <button
                            key={i}
                            onClick={() => setPrompt(example)}
                            disabled={loading}
                            className="px-2 py-1.5 text-xs text-left bg-gray-100 dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-gray-200 dark:border-gray-700 rounded-lg transition-all"
                          >
                            {example}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Font Selector */}
                    <div>
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1">
                        <Type className="h-3 w-3" />
                        Font Style
                      </p>
                      <div className="grid grid-cols-5 gap-2">
                        {fonts.map((font) => (
                          <button
                            key={font.name}
                            onClick={() => setSelectedFont(font)}
                            className={`px-2 py-2 text-xs rounded-lg border-2 transition-all ${
                              selectedFont.name === font.name
                                ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/20'
                                : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
                            }`}
                            style={{ fontFamily: font.value }}
                          >
                            {font.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theme Selector with Color Picker */}
                    <div>
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1">
                        <Palette className="h-3 w-3" />
                        Color Theme
                      </p>
                      <div className="grid grid-cols-7 gap-2">
                        {colorThemes.map((theme) => (
                          <button
                            key={theme.name}
                            onClick={() => {
                              setSelectedTheme(theme);
                              if (theme.name === 'Custom') {
                                setShowColorPicker(true);
                              } else {
                                setShowColorPicker(false);
                              }
                            }}
                            className={`relative p-1.5 rounded-lg border-2 transition-all ${
                              selectedTheme.name === theme.name
                                ? 'border-purple-600 ring-2 ring-purple-200'
                                : 'border-gray-200 dark:border-gray-700'
                            }`}
                          >
                            {theme.name === 'Custom' ? (
                              <div 
                                className="w-full h-10 rounded flex items-center justify-center"
                                style={{ backgroundColor: customColor }}
                              >
                                <Palette className="w-4 h-4 text-white" />
                              </div>
                            ) : (
                              <div className={`w-full h-10 rounded bg-gradient-to-br ${theme.gradient}`} />
                            )}
                            <p className="text-[10px] font-semibold text-gray-700 dark:text-gray-300 text-center mt-1 truncate">
                              {theme.name}
                            </p>
                            {selectedTheme.name === theme.name && (
                              <div className="absolute -top-1 -right-1 w-4 h-4 bg-purple-600 rounded-full flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Color Picker */}
                      {showColorPicker && selectedTheme.name === 'Custom' && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                        >
                          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Pick Your Color</p>
                          <HexColorPicker color={customColor} onChange={setCustomColor} className="w-full" />
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              type="text"
                              value={customColor}
                              onChange={(e) => setCustomColor(e.target.value)}
                              className="flex-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                            />
                            <div 
                              className="w-8 h-8 rounded border-2 border-gray-300 dark:border-gray-600"
                              style={{ backgroundColor: customColor }}
                            />
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Plan Stage */}
                {stage === 'plan' && formPlan && (
                  <motion.div
                    key="plan"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-4"
                  >
                    <div className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`p-2 rounded-lg bg-gradient-to-br ${selectedTheme.gradient}`}>
                          <FileText className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                            {formPlan.title || 'Your Form'}
                          </h3>
                          <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                            {formPlan.description}
                          </p>
                        </div>
                      </div>
                      
                      <div className="bg-white/80 dark:bg-gray-800/80 rounded-lg p-3 space-y-1.5">
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                          {formPlan.fields?.length || 0} Fields
                        </p>
                        {formPlan.fields?.slice(0, 6).map((field: any, index: number) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700/50 rounded"
                          >
                            <div className={`w-5 h-5 rounded bg-gradient-to-br ${selectedTheme.gradient} flex items-center justify-center text-white text-[10px] font-bold`}>
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                                {field.name}
                              </p>
                              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                                {field.type} {field.required && '• Required'}
                              </p>
                            </div>
                          </div>
                        ))}
                        {formPlan.fields?.length > 6 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 text-center pt-1">
                            +{formPlan.fields.length - 6} more
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-3 px-2 py-1.5 bg-white/60 dark:bg-gray-800/60 rounded">
                        <div className={`w-2 h-2 rounded-full ${selectedTheme.name === 'Custom' ? '' : `bg-gradient-to-r ${selectedTheme.gradient}`}`} style={selectedTheme.name === 'Custom' ? { backgroundColor: customColor } : {}} />
                        <span className="text-xs text-gray-700 dark:text-gray-300">{selectedTheme.name} • {selectedFont.name}</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Preview Stage */}
                {stage === 'preview' && generatedForm && (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-4"
                  >
                    <div className="text-center mb-4">
                      <div className={`inline-flex w-12 h-12 rounded-full bg-gradient-to-br ${selectedTheme.gradient} items-center justify-center mb-3`}>
                        <Check className="h-6 w-6 text-white" />
                      </div>
                      <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
                        Form Created!
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Your <span className="font-semibold">{generatedForm?.title || 'form'}</span> is ready
                      </p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 space-y-1.5">
                      <div className="flex items-center gap-2 mb-2">
                        <Eye className="h-3 w-3 text-purple-600" />
                        <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">Preview</h4>
                      </div>
                      {generatedForm.elements?.slice(0, 5).map((el: any, i: number) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 p-2 bg-white dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600"
                        >
                          <div className={`w-5 h-5 rounded bg-gradient-to-br ${selectedTheme.gradient} flex items-center justify-center text-white text-[10px] font-bold`}>
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-semibold text-gray-900 dark:text-white block truncate">
                              {el.label || el.type}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">
                              {el.type}
                            </span>
                          </div>
                        </div>
                      ))}
                      {generatedForm.elements?.length > 5 && (
                        <p className="text-xs text-gray-500 text-center pt-1">
                          +{generatedForm.elements.length - 5} more
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Compact Footer */}
            <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-3 flex items-center justify-between">
              {stage === 'input' && (
                <>
                  <button
                    onClick={onClose}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={generatePlan}
                    disabled={!prompt.trim() || loading}
                    className="px-4 py-1.5 text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:shadow-lg disabled:opacity-50 transition-all flex items-center gap-1.5"
                  >
                    {loading ? 'Generating...' : 'Create Plan'} 
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </>
              )}

              {stage === 'plan' && (
                <>
                  <button
                    onClick={() => setStage('input')}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleBuild}
                    disabled={loading}
                    className="px-4 py-1.5 text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:shadow-lg disabled:opacity-50 transition-all flex items-center gap-1.5"
                  >
                    Build Form <Rocket className="w-3 h-3" />
                  </button>
                </>
              )}

              {stage === 'preview' && (
                <>
                  <button
                    onClick={handleReset}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all"
                  >
                    New Form
                  </button>
                  <button
                    onClick={handleOpenBuilder}
                    className="px-4 py-1.5 text-xs font-semibold bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-1.5"
                  >
                    Open Builder <ArrowRight className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
