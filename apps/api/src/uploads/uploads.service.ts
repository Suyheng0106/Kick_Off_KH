import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class UploadsService {
  private readonly isConfigured: boolean;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    this.isConfigured = Boolean(cloudName && apiKey && apiSecret);

    if (this.isConfigured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
    }
  }

  /**
   * Streams an in-memory image Buffer directly to Cloudinary and returns its HTTPS URL.
   * Never writes uploaded files to local disk (safe for stateless hosting like Render/Railway).
   */
  async uploadVenuePhoto(buffer: Buffer): Promise<string> {
    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in apps/api/.env',
      );
    }

    return new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'kickoff-kh/venues',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            return reject(
              new InternalServerErrorException('Failed to upload image'),
            );
          }
          resolve(result.secure_url);
        },
      );

      uploadStream.end(buffer);
    });
  }
}
