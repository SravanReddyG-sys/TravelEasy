import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { GatewayImageService, TRANSPARENT_IMAGE_PLACEHOLDER } from './gateway-image.service';

describe('GatewayImageService', () => {
  let service: GatewayImageService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [GatewayImageService]
    });
    service = TestBed.inject(GatewayImageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should return local assets, data URLs, and external non-ngrok URLs synchronously', () => {
    expect(service.getDisplayUrl('assets/images/travel-easy-bus.png')).toBe('assets/images/travel-easy-bus.png');
    expect(service.getDisplayUrl('/assets/images/layout.png')).toBe('/assets/images/layout.png');
    expect(service.getDisplayUrl('data:image/png;base64,AAA')).toBe('data:image/png;base64,AAA');
    expect(service.getDisplayUrl('https://images.unsplash.com/photo-1.jpg')).toBe('https://images.unsplash.com/photo-1.jpg');
  });

  it('should fetch ngrok /api image blobs and notify listener with object URL', () => {
    const ngrokUrl = 'https://example-test.ngrok-free.dev/api/hotels/images/hotel_1.png';
    const onUpdate = jasmine.createSpy('onUpdate');
    spyOn(URL, 'createObjectURL').and.returnValue('blob:http://localhost/mock-image-1');

    const initial = service.getDisplayUrl(ngrokUrl, 'fallback.png', onUpdate);
    expect(initial).toBe(TRANSPARENT_IMAGE_PLACEHOLDER);

    // Duplicate call while loading should reuse single in-flight request
    expect(service.getDisplayUrl(ngrokUrl, 'fallback.png', onUpdate)).toBe(TRANSPARENT_IMAGE_PLACEHOLDER);

    const req = httpMock.expectOne(ngrokUrl);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['fake-png'], { type: 'image/png' }));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(service.getDisplayUrl(ngrokUrl, 'fallback.png')).toBe('blob:http://localhost/mock-image-1');
  });

  it('should fall back gracefully if ngrok response is non-image text (ERR_NGROK_6024)', () => {
    const ngrokUrl = 'https://example-test.ngrok-free.dev/api/buses/images/bus_1.jpg';
    const onUpdate = jasmine.createSpy('onUpdate');

    service.getDisplayUrl(ngrokUrl, 'assets/images/travel-easy-bus.png', onUpdate);
    const req = httpMock.expectOne(ngrokUrl);
    req.flush(new Blob(['ERR_NGROK_6024'], { type: 'text/plain' }));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(service.getDisplayUrl(ngrokUrl, 'assets/images/travel-easy-bus.png')).toBe('assets/images/travel-easy-bus.png');
  });
});
