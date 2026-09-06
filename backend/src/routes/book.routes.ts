import { Router } from 'express';
import {
  getAllBooks,
  getMyBooks,
  checkBookExists,
  getBookBySlug,
  createBook,
  saveBookSegments,
  searchSegments,
  deleteBook,
} from '../controllers/book.controller';
import { requireAuth, optionalAuth } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', optionalAuth, getAllBooks);
router.get('/my-books', requireAuth, getMyBooks);
router.get('/check-exists', optionalAuth, checkBookExists);
router.get('/:slug', optionalAuth, getBookBySlug);
router.post('/', requireAuth, createBook);
router.post('/:id/segments', requireAuth, saveBookSegments);
router.get('/:id/search', optionalAuth, searchSegments);
router.delete('/:id', requireAuth, deleteBook);

export default router;
