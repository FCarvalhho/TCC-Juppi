import {api} from '../../live/api';
import {allPages} from '../../live/pagination';
import * as domain from '../../integration/domain';
import {checkoutStorage} from './checkoutStorage';
import {createPaymentService} from './createPaymentService';
const payment=createPaymentService({api,allPages,domain:{...domain,loadSports:domain.loadPublicSports},storage:checkoutStorage});
export const paymentService=payment.service;
export const setBookingIdentity=payment.setIdentity;
export const clearBookingIdentity=payment.clearIdentity;
