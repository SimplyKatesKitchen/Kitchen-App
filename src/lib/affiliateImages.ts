import affiliateHeroCommunity from '../assets/images/affiliate_hero_community_1798506494627.jpg';
import gymClubSweat from '../assets/images/gym_club_sweat_1798506493961.jpg';
import gymGfitCherryHill from '../assets/images/gym_gfit_cherry_hill_1798506494547.jpg';
import gymLaughingBuddha from '../assets/images/gym_laughing_buddha_1798506495848.jpg';
import gymTheFirm from '../assets/images/gym_the_firm_1798506497490.jpg';
import type { GymAffiliateId } from '../types';

export const AFFILIATE_HERO_IMAGE = affiliateHeroCommunity;

export const GYM_AFFILIATE_IMAGES: Record<GymAffiliateId, string> = {
  'club-sweat': gymClubSweat,
  'gfit-cherry-hill': gymGfitCherryHill,
  'laughing-buddha': gymLaughingBuddha,
  'the-firm': gymTheFirm,
};
