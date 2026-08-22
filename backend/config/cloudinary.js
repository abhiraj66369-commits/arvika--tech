const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Avatars
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: { folder:'arvika/avatars', allowed_formats:['jpg','jpeg','png','webp'],
    transformation:[{ width:400,height:400,crop:'fill',gravity:'face',quality:'auto' }] },
});

// Identity docs
const docStorage = new CloudinaryStorage({
  cloudinary,
  params: { folder:'arvika/documents', allowed_formats:['pdf','jpg','jpeg','png'], resource_type:'auto' },
});

// Project deliverables
const deliverableStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    const isPdf   = file.mimetype === 'application/pdf';
    return { folder:'arvika/deliverables', resource_type: isVideo?'video':isPdf?'raw':'image',
      allowed_formats:['jpg','jpeg','png','pdf','mp4','mov','webm','gif','webp'] };
  },
});

// Chat files
const chatFileStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    const isPdf   = file.mimetype === 'application/pdf';
    return { folder:'arvika/chat', resource_type: isVideo?'video':isPdf?'raw':'image',
      allowed_formats:['jpg','jpeg','png','pdf','mp4','mov','gif','webp'] };
  },
});

// Project thumbnail
const thumbnailStorage = new CloudinaryStorage({
  cloudinary,
  params: { folder:'arvika/thumbnails', allowed_formats:['jpg','jpeg','png','webp'],
    transformation:[{ width:800,height:450,crop:'fill',quality:'auto' }] },
});

// Project files (agreement, requirements, designs)
const projectFileStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    const isPdf   = file.mimetype === 'application/pdf';
    const isDoc   = ['application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                     'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                     'application/zip','text/plain'].includes(file.mimetype);
    return { folder:'arvika/project-files', resource_type: (isVideo?'video':(isPdf||isDoc)?'raw':'image'),
      allowed_formats:['jpg','jpeg','png','pdf','mp4','mov','doc','docx','xls','xlsx','zip','txt','webp'] };
  },
});

// Email attachments
const emailAttachStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    const isPdf   = file.mimetype === 'application/pdf';
    const isDoc   = file.mimetype.includes('word') || file.mimetype.includes('excel') ||
                    file.mimetype.includes('spreadsheet') || file.mimetype === 'text/plain' ||
                    file.mimetype === 'application/zip';
    return { folder:'arvika/emails', resource_type: isVideo?'video':(isPdf||isDoc)?'raw':'image',
      allowed_formats:['jpg','jpeg','png','pdf','mp4','mov','doc','docx','xls','xlsx','zip','txt','gif','webp'] };
  },
});

// Payment proof
const paymentProofStorage = new CloudinaryStorage({
  cloudinary,
  params: { folder:'arvika/payment-proofs', allowed_formats:['jpg','jpeg','png','webp','pdf'],
    resource_type:'auto' },
});

const uploadAvatar        = multer({ storage: avatarStorage,        limits:{ fileSize:5*1024*1024 } });
const uploadDoc           = multer({ storage: docStorage,           limits:{ fileSize:10*1024*1024 } });
const uploadDeliverable   = multer({ storage: deliverableStorage,   limits:{ fileSize:50*1024*1024 } });
const uploadChatFile      = multer({ storage: chatFileStorage,      limits:{ fileSize:20*1024*1024 } });
const uploadThumbnail     = multer({ storage: thumbnailStorage,     limits:{ fileSize:5*1024*1024 } });
const uploadProjectFile   = multer({ storage: projectFileStorage,   limits:{ fileSize:30*1024*1024 } });
const uploadEmailAttach   = multer({ storage: emailAttachStorage,   limits:{ fileSize:25*1024*1024 } });
const uploadPaymentProof  = multer({ storage: paymentProofStorage,  limits:{ fileSize:10*1024*1024 } });

async function deleteFile(publicId, resourceType='image') {
  try { await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }); }
  catch(err) { console.error('Cloudinary delete error:', err.message); }
}

module.exports = {
  cloudinary,
  uploadAvatar, uploadDoc, uploadDeliverable, uploadChatFile,
  uploadThumbnail, uploadProjectFile, uploadEmailAttach, uploadPaymentProof,
  deleteFile
};
