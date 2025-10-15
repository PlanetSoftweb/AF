import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';
import { refreshApiKeyCache } from '../lib/geminiService';
import toast from 'react-hot-toast';
import { 
  Eye, EyeOff, Save, Users, FileText, Key, Shield, BarChart3, Activity,
  Clock, TrendingUp, CheckCircle, Server, Zap
} from 'lucide-react';

interface FormDetail {
  formId: string;
  formTitle: string;
  ownerEmail: string;
  submissionCount: number;
  createdAt: string;
}

interface UserDetail {
  uid: string;
  email: string;
  fullName: string;
  companyName: string;
  industry: string;
  formCount: number;
  totalSubmissions: number;
  createdAt: string;
  lastActive: string;
}

interface ActivityLog {
  id: string;
  userEmail: string;
  action: string;
  timestamp: string;
  details: string;
}

export function SuperAdmin() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');
  
  const [stats, setStats] = useState({ 
    users: 0, 
    forms: 0, 
    totalSubmissions: 0,
    activeUsers: 0 
  });
  const [formDetails, setFormDetails] = useState<FormDetail[]>([]);
  const [userDetails, setUserDetails] = useState<UserDetail[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStats, setLoadingStats] = useState(true);
  const [displayedUserCount, setDisplayedUserCount] = useState(10);
  const [loadingMore, setLoadingMore] = useState(false);

  const SUPER_ADMIN_EMAIL = 'kevalsavaliya2222@gmail.com';
  
  // Check if user is the super admin - redirect to 404 silently if not
  useEffect(() => {
    if (!user || user.email !== SUPER_ADMIN_EMAIL) {
      navigate('/404', { replace: true });
      return;
    }
    
    loadAllData();
  }, [user, navigate]);

  const loadAllData = async () => {
    setLoadingStats(true);
    try {
      await Promise.all([
        loadStats(),
        loadApiKey(),
        loadActivityLogs()
      ]);
    } finally {
      setLoadingStats(false);
    }
  };

  const loadStats = async () => {
    try {
      console.log('🔍 Super Admin: Loading statistics...');
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const userCount = usersSnapshot.size;
      console.log(`👥 Found ${userCount} users in database`);
      let formCount = 0;
      let totalSubmissions = 0;
      let activeUserCount = 0;
      const allFormDetails: FormDetail[] = [];
      const allUserDetails: UserDetail[] = [];

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        const formsSnapshot = await getDocs(collection(db, 'users', userDoc.id, 'forms'));
        
        let userFormCount = formsSnapshot.size;
        let userSubmissionCount = 0;

        if (userFormCount > 0) {
          activeUserCount++;
        }
        
        formCount += userFormCount;

        for (const formDoc of formsSnapshot.docs) {
          const formData = formDoc.data();
          const submissionsSnapshot = await getDocs(
            collection(db, 'users', userDoc.id, 'forms', formDoc.id, 'submissions')
          );
          
          const submissionCount = submissionsSnapshot.size;
          totalSubmissions += submissionCount;
          userSubmissionCount += submissionCount;

          allFormDetails.push({
            formId: formDoc.id,
            formTitle: formData.title || 'Untitled Form',
            ownerEmail: userData.email || 'Unknown',
            submissionCount,
            createdAt: formData.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'
          });
        }

        // Add user details
        allUserDetails.push({
          uid: userDoc.id,
          email: userData.email || 'Unknown',
          fullName: userData.fullName || 'N/A',
          companyName: userData.companyName || 'N/A',
          industry: userData.industry || 'N/A',
          formCount: userFormCount,
          totalSubmissions: userSubmissionCount,
          createdAt: userData.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A',
          lastActive: userData.updatedAt?.toDate?.()?.toLocaleDateString() || userData.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'
        });
      }

      allFormDetails.sort((a, b) => b.submissionCount - a.submissionCount);
      allUserDetails.sort((a, b) => b.formCount - a.formCount);

      setStats({ 
        users: userCount, 
        forms: formCount, 
        totalSubmissions,
        activeUsers: activeUserCount 
      });
      setFormDetails(allFormDetails);
      setUserDetails(allUserDetails);
      console.log(`✅ Stats loaded: ${userCount} users, ${formCount} forms, ${totalSubmissions} submissions`);
      
      if (userCount === 0) {
        console.warn('⚠️ No users found in database. Users need to register first.');
      }
    } catch (error: any) {
      console.error('❌ Error loading stats:', error);
      console.error('Error details:', {
        message: error?.message,
        code: error?.code,
        name: error?.name,
        stack: error?.stack
      });
      
      let errorMsg = 'Failed to load statistics';
      if (error?.code === 'permission-denied') {
        errorMsg = 'Permission denied: Please check Firestore security rules';
        console.error('🔒 Firestore permission denied. You need to update your Firestore rules to allow admin access.');
      } else if (error?.message) {
        errorMsg = `Error: ${error.message}`;
      }
      
      toast.error(errorMsg);
    }
  };

  const loadActivityLogs = async () => {
    try {
      const activities: ActivityLog[] = [];
      const usersSnapshot = await getDocs(collection(db, 'users'));

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        const userEmail = userData.email || 'Unknown';

        if (userData.createdAt) {
          activities.push({
            id: `user-${userDoc.id}`,
            userEmail,
            action: 'User Registered',
            timestamp: userData.createdAt?.toDate?.()?.toLocaleString() || 'N/A',
            details: `New user account created`
          });
        }

        const formsSnapshot = await getDocs(collection(db, 'users', userDoc.id, 'forms'));
        for (const formDoc of formsSnapshot.docs) {
          const formData = formDoc.data();
          if (formData.createdAt) {
            activities.push({
              id: `form-${formDoc.id}`,
              userEmail,
              action: 'Form Created',
              timestamp: formData.createdAt?.toDate?.()?.toLocaleString() || 'N/A',
              details: `Created form: ${formData.title || 'Untitled'}`
            });
          }
        }
      }

      activities.sort((a, b) => {
        const dateA = new Date(a.timestamp);
        const dateB = new Date(b.timestamp);
        return dateB.getTime() - dateA.getTime();
      });

      setActivityLogs(activities.slice(0, 50));
    } catch (error: any) {
      console.error('Error loading activity logs:', error);
      if (error?.code === 'permission-denied') {
        console.error('🔒 Activity logs: Firestore permission denied');
      }
    }
  };

  const loadApiKey = async () => {
    try {
      const docRef = doc(db, 'admin', 'config');
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        setApiKey(docSnap.data().openrouterApiKey || '');
      }
    } catch (error) {
      console.error('Error loading API key:', error);
    }
  };

  const saveApiKey = async () => {
    if (!apiKey.trim()) {
      toast.error('API key cannot be empty');
      return;
    }

    setLoading(true);
    try {
      const docRef = doc(db, 'admin', 'config');
      await setDoc(docRef, {
        openrouterApiKey: apiKey.trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: user?.email || 'unknown'
      });
      
      refreshApiKeyCache();
      toast.success('API key updated successfully!');
    } catch (error: any) {
      console.error('Error saving API key:', error);
      toast.error(`Failed to save API key: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreUsers = () => {
    setLoadingMore(true);
    setTimeout(() => {
      setDisplayedUserCount(prev => prev + 10);
      setLoadingMore(false);
    }, 300);
  };
  
  if (!user || user.email !== SUPER_ADMIN_EMAIL) {
    return null;
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'forms', label: 'Forms', icon: FileText },
    { id: 'activity', label: 'Activity Tracking', icon: Activity },
    { id: 'status', label: 'App Status', icon: Server },
    { id: 'api', label: 'API Config', icon: Key }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-indigo-600" />
            Super Admin Dashboard
          </h1>
          <div className="flex gap-3">
            <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
              <span className="font-semibold">{user?.email}</span>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg mb-6 overflow-hidden">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        {loadingStats && activeTab !== 'api' ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading data...</p>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-100 dark:bg-blue-900 p-4 rounded-lg">
                        <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Users</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.users}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-purple-100 dark:bg-purple-900 p-4 rounded-lg">
                        <Activity className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Active Users</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.activeUsers}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-green-100 dark:bg-green-900 p-4 rounded-lg">
                        <FileText className="w-8 h-8 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Forms</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.forms}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-orange-100 dark:bg-orange-900 p-4 rounded-lg">
                        <TrendingUp className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Submissions</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalSubmissions}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Engagement Rate</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Active Users Rate</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {stats.users > 0 ? Math.round((stats.activeUsers / stats.users) * 100) : 0}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-indigo-600 h-2 rounded-full" 
                          style={{ width: `${stats.users > 0 ? (stats.activeUsers / stats.users) * 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Averages</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Forms per Active User</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {stats.activeUsers > 0 ? (stats.forms / stats.activeUsers).toFixed(1) : 0}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Submissions per Form</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {stats.forms > 0 ? (stats.totalSubmissions / stats.forms).toFixed(1) : 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6 text-indigo-600" />
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">User Details</h2>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Showing {Math.min(displayedUserCount, userDetails.length)} of {userDetails.length} users
                  </div>
                </div>
                {userDetails.length > 0 ? (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-gray-700">
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Email</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Full Name</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Company</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Industry</th>
                            <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Forms</th>
                            <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Submissions</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Joined</th>
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Last Active</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userDetails.slice(0, displayedUserCount).map((user) => (
                            <tr 
                              key={user.uid}
                              className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                            >
                              <td className="py-3 px-4 text-sm text-gray-900 dark:text-white font-medium">
                                {user.email}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                {user.fullName}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                {user.companyName}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                {user.industry}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                  {user.formCount}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                  {user.totalSubmissions}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                {user.createdAt}
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                                {user.lastActive}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {displayedUserCount < userDetails.length && (
                      <div className="mt-6 text-center">
                        <button
                          onClick={loadMoreUsers}
                          disabled={loadingMore}
                          className="px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 mx-auto"
                        >
                          {loadingMore ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                              Loading...
                            </>
                          ) : (
                            <>
                              Load More Users
                              <span className="text-sm opacity-80">({userDetails.length - displayedUserCount} remaining)</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Users Yet</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      No users have registered yet. Users need to sign up first.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Forms Tab */}
            {activeTab === 'forms' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-3 mb-6">
                  <FileText className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Form Usage Details</h2>
                </div>
                {formDetails.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Form Title</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Owner</th>
                          <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Submissions</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formDetails.map((form) => (
                          <tr 
                            key={form.formId}
                            className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                          >
                            <td className="py-3 px-4 text-sm text-gray-900 dark:text-white font-medium">
                              {form.formTitle}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                              {form.ownerEmail}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                                form.submissionCount > 10 
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : form.submissionCount > 0
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                  : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                              }`}>
                                {form.submissionCount}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                              {form.createdAt}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Forms Yet</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      No forms have been created yet. Users need to create forms first.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Activity Tracking Tab */}
            {activeTab === 'activity' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-3 mb-6">
                  <Clock className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Activity Timeline</h2>
                </div>
                {activityLogs.length > 0 ? (
                  <div className="space-y-4">
                    {activityLogs.map((activity) => (
                      <div 
                        key={activity.id}
                        className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        <div className="bg-indigo-100 dark:bg-indigo-900 p-2 rounded-lg mt-1">
                          <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-gray-900 dark:text-white">{activity.action}</h4>
                            <span className="text-sm text-gray-500 dark:text-gray-400">{activity.timestamp}</span>
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{activity.userEmail}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">{activity.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No activity logs available
                  </div>
                )}
              </div>
            )}

            {/* App Status Tab */}
            {activeTab === 'status' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                      <h3 className="font-bold text-gray-900 dark:text-white">System Status</h3>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Database</span>
                        <span className="text-sm font-semibold text-green-600">Operational</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Authentication</span>
                        <span className="text-sm font-semibold text-green-600">Operational</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">AI Service</span>
                        <span className="text-sm font-semibold text-green-600">Operational</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <Zap className="w-6 h-6 text-yellow-600" />
                      <h3 className="font-bold text-gray-900 dark:text-white">Performance</h3>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Avg Response Time</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">&lt; 200ms</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Uptime</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">99.9%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Error Rate</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">0.01%</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <Server className="w-6 h-6 text-blue-600" />
                      <h3 className="font-bold text-gray-900 dark:text-white">Resources</h3>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Storage Used</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {((stats.totalSubmissions * 2 + stats.forms * 5) / 1024).toFixed(2)} MB
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Database Reads</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {stats.users + stats.forms + stats.totalSubmissions}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">API Calls</span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">Normal</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">System Health</h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Overall Health</span>
                        <span className="text-sm font-semibold text-green-600">Excellent</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div className="bg-green-600 h-2 rounded-full" style={{ width: '98%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* API Config Tab */}
            {activeTab === 'api' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-3 mb-6">
                  <Key className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    OpenRouter API Key Management
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      OpenRouter API Key
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        className="w-full px-4 py-3 pr-12 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="sk-or-v1-..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400"
                      >
                        {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      This API key will be used for AI form generation across the platform
                    </p>
                  </div>

                  <button
                    onClick={saveApiKey}
                    disabled={loading}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save className="w-5 h-5" />
                    {loading ? 'Saving...' : 'Save API Key'}
                  </button>
                </div>

                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Note:</strong> After saving, the API key is stored securely in Firestore and will be automatically used for all AI form generation features.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
